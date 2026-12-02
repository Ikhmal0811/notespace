<script setup>
import { computed, ref, onMounted } from 'vue'
import AppSidebar from './components/app/AppSidebar.vue'
import NoteEditor from './components/notes/NoteEditor.vue'
import NotesView from './views/NotesView.vue'
import { useNotes } from './composables/useNotes.js'

const { openEditor, status, counts, loadCounts } = useNotes()

const sidebarOpen = ref(false)
const section = ref('all')

const viewStatus = computed(() => {
  if (section.value === 'archive') return 'archived'
  if (section.value === 'trash') return 'trash'
  return 'active'
})

const startNewNote = () => {
  sidebarOpen.value = false
  openEditor(null)
}

onMounted(() => {
  loadCounts()
})
</script>

<template>
  <div class="min-h-screen bg-app text-ink lg:flex">
    <AppSidebar
      :open="sidebarOpen"
      :section="section"
      :counts="counts"
      @close="sidebarOpen = false"
      @new-note="startNewNote"
      @section-change="section = $event"
    />

    <div class="flex min-w-0 flex-1 flex-col">
      <NotesView
        :status="viewStatus"
        :section="section"
        @open-sidebar="sidebarOpen = true"
      />
    </div>

    <NoteEditor />
  </div>
</template>
