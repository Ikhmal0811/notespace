<script setup>
import {
  Archive,
  Clock3,
  Moon,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Settings2,
  StickyNote,
  Sun,
  Trash2,
  X,
} from 'lucide-vue-next'
import { useTheme } from '../../composables/useTheme.js'
import { useFolders } from '../../composables/useFolders.js'
import { useTags } from '../../composables/useTags.js'
import FolderList from './FolderList.vue'
import TagList from './TagList.vue'

const sectionForLabel = (label) => {
  if (label === 'All Notes') return 'all'
  if (label === 'Pinned Notes') return 'pinned'
  if (label === 'Recently Updated') return 'recent'
  return null
}

const props = defineProps({
  open: { type: Boolean, default: false },
  section: { type: String, default: 'all' },
  counts: {
    type: Object,
    default: () => ({ all: 0, pinned: 0, archived: 0, trash: 0 }),
  },
})

const emit = defineEmits(['close', 'new-note', 'section-change'])

const { theme, toggleTheme } = useTheme()
const { activeFolderId, clearSelection } = useFolders()
const { activeTagId, clearSelection: clearTagSelection } = useTags()

const workspace = [
  { label: 'All Notes', icon: StickyNote, section: 'all', countKey: 'all' },
  { label: 'Pinned Notes', icon: Pin, section: 'pinned', countKey: 'pinned' },
  { label: 'Recently Updated', icon: Clock3, section: 'recent' },
]

const manage = [
  { label: 'Archive', icon: Archive, section: 'archive', countKey: 'archived' },
  { label: 'Trash', icon: Trash2, section: 'trash', countKey: 'trash' },
]

const isActive = (item) => {
  if (item.section === 'all') {
    return props.section === 'all' && !activeFolderId.value && !activeTagId.value
  }

  return props.section === item.section
}

const onWorkspaceClick = (item) => {
  clearSelection()
  clearTagSelection()
  if (item.section) {
    emit('section-change', item.section)
  }
  emit('close')
}

const onManageClick = (item) => {
  clearSelection()
  clearTagSelection()
  emit('section-change', item.section)
  emit('close')
}

const onFolderOrTagClick = () => {
  emit('section-change', 'all')
  emit('close')
}


</script>

<template>
  <div>
    <div
      v-if="open"
      class="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
      @click="$emit('close')"
    />

    <aside
  class="fixed inset-y-0 left-0 z-40 flex w-[276px] shrink-0 flex-col border-r border-line bg-sidebar transition-transform duration-200 ease-out lg:static lg:h-screen lg:translate-x-0"
  :class="open ? 'translate-x-0' : '-translate-x-full'"
>
      <div class="flex items-center gap-2.5 px-5 pb-4 pt-5">
        <span
          class="flex size-9 items-center justify-center rounded-xl bg-accent text-white shadow-[0_0_0_1px_rgba(119,112,245,0.35),0_8px_20px_-8px_rgba(119,112,245,0.7)]"
        >
          <NotebookPen class="size-5" aria-hidden="true" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-[15px] font-semibold tracking-tight">NoteSpace</p>
          <p class="text-xs text-muted">Personal workspace</p>
        </div>
        <button
          type="button"
          class="rounded-lg p-1.5 text-muted transition hover:bg-panel-hover hover:text-ink lg:hidden"
          aria-label="Close navigation"
          @click="$emit('close')"
        >
          <X class="size-5" />
        </button>
      </div>

      <div class="px-4">
        <button
          type="button"
          class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white transition hover:brightness-110 active:brightness-95"
          @click="$emit('new-note')"
        >
          <Plus class="size-4" aria-hidden="true" />
          New note
        </button>

        
      </div>

      <nav class="mt-6 flex-1 space-y-6 overflow-y-auto px-3 pb-4" aria-label="Main">
        <div>
          <p class="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/80">
            Workspace
          </p>
          <ul class="space-y-0.5">
            <li v-for="item in workspace" :key="item.label">
              <button
                type="button"
                class="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition"
                :class="
                  isActive(item)
                    ? 'bg-accent-soft text-ink'
                    : 'text-muted hover:bg-panel-hover hover:text-ink'
                "
                :aria-current="isActive(item) ? 'page' : undefined"
                @click="onWorkspaceClick(item)"
              >
                <component
                  :is="item.icon"
                  class="size-4 shrink-0"
                  :class="isActive(item) ? 'text-accent' : 'text-muted group-hover:text-ink'"
                  aria-hidden="true"
                />
                <span class="flex-1 text-left">{{ item.label }}</span>
                <span
                  v-if="item.countKey"
                  class="rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums"
                  :class="isActive(item) ? 'bg-accent/15 text-accent' : 'text-muted'"
                >
                  {{ counts[item.countKey] }}
                </span>
              </button>
            </li>
          </ul>
        </div>

        <FolderList
          @close="emit('close')"
          @section-change="onFolderOrTagClick"
        />

        <TagList
          @close="emit('close')"
          @section-change="onFolderOrTagClick"
        />

        <div>
          <p class="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/80">
            Manage
          </p>
          <ul class="space-y-0.5">
            <li v-for="item in manage" :key="item.label">
              <button
                type="button"
                class="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted transition hover:bg-panel-hover hover:text-ink"
                :class="isActive(item) ? 'bg-accent-soft text-ink' : ''"
                @click="onManageClick(item)"
              >
                <component :is="item.icon" class="size-4 shrink-0" aria-hidden="true" />
                <span class="flex-1 text-left">{{ item.label }}</span>
                <span
                  class="rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted"
                >
                  {{ counts[item.countKey] }}
                </span>
              </button>
            </li>
          </ul>
        </div>
      </nav>

        <div class="border-t border-line px-3 py-3">
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted transition hover:bg-panel-hover hover:text-ink"
            @click="toggleTheme"
          >
            <Sun v-if="theme === 'dark'" class="size-4" aria-hidden="true" />
            <Moon v-else class="size-4" aria-hidden="true" />
            <span class="flex-1 text-left">{{ theme === 'dark' ? 'Light mode' : 'Dark mode' }}</span>
            <span
              class="relative h-5 w-9 rounded-full bg-line transition"
              :class="theme === 'light' ? 'bg-accent/70' : ''"
              aria-hidden="true"
            >
              <span
                class="absolute top-0.5 size-4 rounded-full bg-white transition-all"
                :class="theme === 'light' ? 'left-4.5' : 'left-0.5'"
              />
            </span>
          </button>

          
        </div>
      </aside>
  </div>
</template>