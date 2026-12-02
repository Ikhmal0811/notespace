<script setup>
import { FolderX, LayoutGrid, List, SlidersHorizontal, ArrowUpDown, X } from 'lucide-vue-next'

defineProps({
  folderName: { type: String, default: '' },
  tagName: { type: String, default: '' },
})

defineEmits(['clear-folder', 'clear-tag'])

const filter = defineModel('filter', { type: String, default: 'all' })
const sort = defineModel('sort', { type: String, default: 'updated' })
const view = defineModel('view', { type: String, default: 'grid' })

const filters = [
  { id: 'all', label: 'All' },
  { id: 'media', label: 'Has media' },
  { id: 'pinned', label: 'Pinned' },
]

const sorts = [
  { id: 'updated', label: 'Recently updated' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'alpha', label: 'Alphabetical' },
]
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">
    <div
      class="flex items-center gap-0.5 rounded-lg border border-line bg-panel p-0.5"
      role="group"
      aria-label="Filter notes"
    >
      <button
        v-for="item in filters"
        :key="item.id"
        type="button"
        class="rounded-md px-2.5 py-1.5 text-xs font-medium transition"
        :class="
          filter === item.id
            ? 'bg-accent-soft text-accent'
            : 'text-muted hover:bg-panel-hover hover:text-ink'
        "
        :aria-pressed="filter === item.id"
        @click="filter = item.id"
      >
        {{ item.label }}
      </button>
    </div>

    <button
      v-if="folderName"
      type="button"
      class="inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent-soft px-2.5 py-1.5 text-xs font-medium text-accent transition hover:border-accent/60"
      :aria-label="`Clear folder filter: ${folderName}`"
      @click="$emit('clear-folder')"
    >
      {{ folderName }}
      <FolderX class="size-3.5" aria-hidden="true" />
    </button>

    <button
      v-if="tagName"
      type="button"
      class="inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent-soft px-2.5 py-1.5 text-xs font-medium text-accent transition hover:border-accent/60"
      :aria-label="`Clear tag filter: ${tagName}`"
      @click="$emit('clear-tag')"
    >
      #{{ tagName }}
      <X class="size-3.5" aria-hidden="true" />
    </button>

    <div class="ml-auto flex items-center gap-2">
      <label class="relative">
        <span class="sr-only">Sort notes</span>
        <ArrowUpDown
          class="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <select
          v-model="sort"
          class="appearance-none rounded-lg border border-line bg-panel py-1.5 pl-8 pr-7 text-xs font-medium text-ink transition hover:bg-panel-hover focus:border-accent/60 focus:outline-none"
        >
          <option v-for="item in sorts" :key="item.id" :value="item.id">
            {{ item.label }}
          </option>
        </select>
      </label>

      <div class="flex items-center gap-0.5 rounded-lg border border-line bg-panel p-0.5">
        <button
          type="button"
          class="rounded-md p-1.5 transition"
          :class="view === 'grid' ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink'"
          aria-label="Grid view"
          :aria-pressed="view === 'grid'"
          @click="view = 'grid'"
        >
          <LayoutGrid class="size-4" />
        </button>
        <button
          type="button"
          class="rounded-md p-1.5 transition"
          :class="view === 'list' ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink'"
          aria-label="List view"
          :aria-pressed="view === 'list'"
          @click="view = 'list'"
        >
          <List class="size-4" />
        </button>
      </div>

      <button
        type="button"
        class="hidden items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs font-medium text-muted transition hover:text-ink sm:inline-flex"
      >
        <SlidersHorizontal class="size-3.5" aria-hidden="true" />
        More filters
      </button>
    </div>
  </div>
</template>
