<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-vue-next'
import { useTags } from '../../composables/useTags.js'
import { useFolders } from '../../composables/useFolders.js'




const {
  tags,
  error,
  activeTagId,
  load,
  create,
  rename,
  remove,
  setColor,
  select,
  clearSelection,
} = useTags()

const { clearSelection: clearFolderSelection } = useFolders()

const creating = ref(false)
const newName = ref('')

const pickerTagId = ref(null)

const tagColors = [
  '#A78BFA', // Purple
  '#60A5FA', // Blue
  '#4ADE80', // Green
  '#FACC15', // Yellow
  '#FB923C', // Orange
  '#F472B6', // Pink
  '#F87171', // Red
  '#22D3EE', // Cyan
]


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
    const tag = await create(newName.value.trim())
    cancelCreate()
    if (tag) {
      clearFolderSelection()
      select(tag.id)
    }
  } catch {
    // error surfaced by the composable
  } finally {
    busy.value = false
  }
}

const startRename = async (tag) => {
  editingId.value = tag.id
  editName.value = tag.name
  await nextTick()
  editEl?.focus()
  editEl?.select()
}

const cancelRename = () => {
  editingId.value = null
  editName.value = ''
}

const submitRename = async (tag) => {
  const name = editName.value.trim()
  if (!name || name === tag.name) return cancelRename()
  busy.value = true
  try {
    await rename(tag.id, name)
    cancelRename()
  } catch {
    // error surfaced by the composable
  } finally {
    busy.value = false
  }
}

const confirmDelete = async (tag) => {
  if (!window.confirm(`Delete the tag “${tag.name}”? It will be removed from all notes.`)) return
  try {
    await remove(tag.id)
    if (editingId.value === tag.id) cancelRename()
  } catch {
    // error surfaced by the composable
  }
}

const emit = defineEmits(['close', 'section-change'])

const onSelect = (tag) => {
  clearFolderSelection()
  select(tag.id)
  emit('section-change', 'all')
  emit('close')
}

const onColorPick = async (tag, color) => {
  pickerTagId.value = null
  try {
    await setColor(tag.id, color, tag.name)
  } catch {
    // error surfaced by the composable
  }
}

onMounted(() => load())
</script>

<template>
  <div>
    <div class="flex items-center px-2 pb-1.5">
      <p class="flex-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/80">
        Tags
      </p>
      <button
        type="button"
        class="rounded-md p-1 text-muted transition hover:bg-panel-hover hover:text-ink"
        aria-label="New tag"
        @click="startCreate"
      >
        <Plus class="size-3.5" />
      </button>
    </div>

    <div v-if="creating" class="mb-1 flex items-center gap-1 px-1">
      <input
        ref="createInput"
        v-model="newName"
        type="text"
        placeholder="Tag name"
        maxlength="40"
        class="min-w-0 flex-1 rounded-md border border-accent/50 bg-app px-2 py-1 text-xs text-ink placeholder:text-muted/70 focus:outline-none"
        @keydown.enter.prevent="submitCreate"
        @keydown.esc="cancelCreate"
      />
      <button
        type="button"
        class="rounded-md p-1 text-success transition hover:bg-panel-hover disabled:opacity-50"
        aria-label="Create tag"
        :disabled="busy"
        @click="submitCreate"
      >
        <Check class="size-3.5" />
      </button>
      <button
        type="button"
        class="rounded-md p-1 text-muted transition hover:bg-panel-hover hover:text-ink"
        aria-label="Cancel new tag"
        @click="cancelCreate"
      >
        <X class="size-3.5" />
      </button>
    </div>

    <ul v-if="tags.length" class="space-y-0.5">
      <li v-for="tag in tags" :key="tag.id" class="group">
        <div v-if="editingId === tag.id" class="flex items-center gap-1 px-1 py-0.5">
          <input
            :ref="setEditInput"
            v-model="editName"
            type="text"
            maxlength="40"
            class="min-w-0 flex-1 rounded-md border border-accent/50 bg-app px-2 py-1 text-xs text-ink focus:outline-none"
            @keydown.enter.prevent="submitRename(tag)"
            @keydown.esc="cancelRename"
          />
          <button
            type="button"
            class="rounded-md p-1 text-success transition hover:bg-panel-hover disabled:opacity-50"
            aria-label="Save tag name"
            :disabled="busy"
            @click="submitRename(tag)"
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
          :class="activeTagId === tag.id ? 'bg-accent-soft' : 'hover:bg-panel-hover'"
        >
          <button
            type="button"
            class="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition"
            :class="activeTagId === tag.id ? 'text-ink' : 'text-muted hover:text-ink'"
            :aria-pressed="activeTagId === tag.id"
            @click="onSelect(tag)"
          >
            <span
              class="size-2 shrink-0 rounded-full"
              :style="{ backgroundColor: tag.color }"
              aria-hidden="true"
            />
            <span class="truncate text-left">{{ tag.name }}</span>
            <span class="ml-auto text-[11px] tabular-nums text-muted">{{ tag.note_count }}</span>
          </button>

          <div
            class="relative flex items-center pr-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100"
          >
            <!-- Color button -->
            <button
              type="button"
              class="rounded-md p-1 text-muted transition hover:bg-app/60 hover:text-ink"
              :aria-label="`Change ${tag.name} color`"
              @click="pickerTagId = pickerTagId === tag.id ? null : tag.id"
            >
              <span
                class="block size-3 rounded-full border border-white/20"
                :style="{ backgroundColor: tag.color || '#A78BFA' }"
              ></span>
            </button>

            <!-- Color palette -->
            <div
              v-if="pickerTagId === tag.id"
              class="absolute right-0 top-full z-50 mt-2 flex gap-2 rounded-lg border border-line bg-panel p-2 shadow-xl"
            >
              <button
                v-for="color in tagColors"
                :key="color"
                type="button"
                class="size-5 rounded-full border border-white/20 transition hover:scale-125"
                :style="{ backgroundColor: color }"
                :aria-label="`Select color ${color}`"
                @click="onColorPick(tag, color)"
              ></button>
            </div>

            <!-- Rename button -->
            <button
              type="button"
              class="rounded-md p-1 text-muted transition hover:bg-app/60 hover:text-ink"
              :aria-label="`Rename ${tag.name}`"
              @click="startRename(tag)"
            >
              <Pencil class="size-3.5" />
            </button>

            <!-- Delete button -->
            <button
              type="button"
              class="rounded-md p-1 text-muted transition hover:bg-danger/10 hover:text-danger"
              :aria-label="`Delete ${tag.name}`"
              @click="confirmDelete(tag)"
            >
              <Trash2 class="size-3.5" />
            </button>
          </div>
        </div>
      </li>
    </ul>

    <p v-else class="px-2.5 py-1 text-xs text-muted/80">No tags yet.</p>

    <p v-if="error" class="px-2.5 pt-1 text-[11px] text-danger" role="alert">{{ error }}</p>
  </div>
</template>
