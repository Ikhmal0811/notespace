<script setup>
import { computed, ref } from 'vue'
import AppSidebar from './components/app/AppSidebar.vue'
import NoteEditor from './components/notes/NoteEditor.vue'
import NotesView from './views/NotesView.vue'
import { useNotes } from './composables/useNotes.js'

const { notes, openEditor } = useNotes()

const sidebarOpen = ref(false)

const counts = computed(() => ({
  all: notes.value.length,
  pinned: notes.value.filter((note) => note.is_pinned).length,
}))

const startNewNote = () => {
  sidebarOpen.value = false
  openEditor(null)
}
</script>

<template>
  <div class="min-h-screen bg-app text-ink lg:flex">
    <AppSidebar
      :open="sidebarOpen"
      :counts="counts"
      @close="sidebarOpen = false"
      @new-note="startNewNote"
    />

    <div class="flex min-w-0 flex-1 flex-col">
      <NotesView @open-sidebar="sidebarOpen = true" />
    </div>

    <NoteEditor />
  </div>
</template>
