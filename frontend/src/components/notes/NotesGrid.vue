<script setup>
import { FilePlus2, SearchX } from 'lucide-vue-next'
import NoteCard from './NoteCard.vue'

const props = defineProps({
  notes: { type: Array, default: () => [] },
  view: { type: String, default: 'grid' },
  loading: { type: Boolean, default: false },
  hasFilters: { type: Boolean, default: false },
  section: { type: String, default: 'all' },
})

defineEmits(['toggle-pin', 'archive', 'trash', 'restore', 'purge', 'reset', 'open', 'create'])
</script>

<template>
  <div
    v-if="loading"
    :class="view === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'flex flex-col gap-3'"
    aria-busy="true"
    aria-label="Loading notes"
  >
    <div
      v-for="i in 6"
      :key="i"
      class="animate-pulse overflow-hidden rounded-xl border border-line bg-panel"
      :class="view === 'list' ? 'flex gap-4 p-4' : 'p-4'"
    >
      <div v-if="view === 'grid'" class="mb-4 h-28 rounded-lg bg-panel-hover" />
      <div class="space-y-2.5">
        <div class="h-3 w-16 rounded bg-panel-hover" />
        <div class="h-4 w-3/4 rounded bg-panel-hover" />
        <div class="h-3 w-full rounded bg-panel-hover" />
        <div class="h-3 w-5/6 rounded bg-panel-hover" />
      </div>
    </div>
  </div>

  <div
    v-else-if="notes.length"
    :class="view === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'flex flex-col gap-3'"
  >
    <NoteCard
      v-for="note in notes"
      :key="note.id"
      :note="note"
      :view="view"
      :section="section"
      @open="$emit('open', note)"
      @toggle-pin="$emit('toggle-pin', note)"
      @archive="$emit('archive', note.id)"
      @restore="$emit('restore', note.id)"
      @trash="$emit('trash', note.id)"
      @purge="$emit('purge', note.id)"
    />
  </div>

  <div
    v-else
    class="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-panel/40 px-6 py-16 text-center"
  >
    <span class="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
      <SearchX v-if="hasFilters" class="size-5" aria-hidden="true" />
      <FilePlus2 v-else class="size-5" aria-hidden="true" />
    </span>
    <h2 class="mt-4 text-sm font-semibold text-ink">
      {{ section === 'trash' ? 'Trash is empty' : section === 'archive' ? 'No archived notes' : hasFilters ? 'No notes found' : 'Your space is empty' }}
    </h2>
    <p class="mt-1 max-w-xs text-xs leading-relaxed text-muted">
      {{
        section === 'trash'
          ? ''
          : section === 'archive'
            ? 'Archive notes to keep them out of your main list.'
            : hasFilters
              ? 'Nothing matches this search and filter combination. Try a different keyword.'
              : 'Create your first note and it will show up here.'
      }}
    </p>
    <button
      type="button"
      class="mt-4 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition hover:border-accent/40 hover:text-ink"
      @click="$emit(hasFilters ? 'reset' : 'create')"
    >
      {{ hasFilters ? 'Clear search and filters' : 'Create a note' }}
    </button>
  </div>
</template>
