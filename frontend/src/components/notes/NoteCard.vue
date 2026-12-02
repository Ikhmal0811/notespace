<script setup>
import { computed, ref } from 'vue'
import {
  Archive,
  Image as ImageIcon,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Pin,
  PinOff,
  Play,
  Trash2,
  Video,
} from 'lucide-vue-next'

const props = defineProps({
  note: { type: Object, required: true },
  view: { type: String, default: 'grid' },
  section: { type: String, default: 'all' },
})

defineEmits(['toggle-pin', 'archive', 'trash', 'restore', 'purge', 'open'])

const menuOpen = ref(false)

const cover = computed(() => props.note.attachments?.[0] ?? null)
const extraCount = computed(() => Math.max(0, (props.note.attachments?.length ?? 0) - 1))

const dateFormatter = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
const formatDate = (value) => dateFormatter.format(new Date(value))
</script>

<template>
  <article
  class="group relative flex cursor-pointer rounded-xl border border-line bg-panel transition duration-200 hover:border-accent/40 hover:bg-panel-hover"
  :class="[
    view === 'list' ? 'flex-row items-stretch' : 'flex-col',
    menuOpen ? 'z-50' : '',
  ]"
    tabindex="0"
    role="button"
    :aria-label="`Open ${note.title}`"
    @click="$emit('open')"
    @keydown.enter.prevent="$emit('open')"
  >
    <!-- Tag color bar -->
  <div
    v-if="note.tags?.length"
    class="flex shrink-0 gap-px overflow-hidden"
    :class="view === 'list' ? 'w-1.5 flex-col rounded-l-xl' : 'h-8 w-full rounded-t-xl'"
    aria-hidden="true"
  >
    <span
      v-for="tag in note.tags"
      :key="tag.id ?? tag.name"
      class="flex-1"
      :style="{ backgroundColor: tag.color || 'var(--app-accent)' }"
      :title="tag.name"
    />
  </div>


    <!-- Media preview -->
    <div
      v-if="cover"
      class="relative shrink-0 overflow-hidden bg-panel-hover"
      :class="view === 'list' ? 'w-24 sm:w-28' : 'h-36 w-full'"
    >
      <img
        v-if="cover?.media_type === 'image'"
        :src="cover.url"
        :alt="cover.original_name"
        class="absolute inset-0 size-full object-cover"
        loading="lazy"
      />
      <template v-else-if="cover?.media_type === 'video'">
        <video
          :src="cover.url"
          muted
          playsinline
          preload="metadata"
          class="absolute inset-0 size-full object-cover"
        />
        <span class="absolute inset-0 flex items-center justify-center">
          <span
            class="flex size-10 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/30 backdrop-blur-sm transition group-hover:scale-105"
          >
            <Play class="ml-0.5 size-4 fill-current" />
          </span>
        </span>
      </template>
      <template v-else>
        <div class="absolute inset-0 bg-gradient-to-br" :class="note.palette" />
        <div
          class="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.5),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(119,112,245,0.6),transparent_50%)]"
        />
      </template>

      <component
        :is="cover?.media_type === 'video' ? Video : ImageIcon"
        v-if="!cover || cover.media_type === 'video'"
        class="absolute bottom-3 left-3 size-4 text-white/70"
        aria-hidden="true"
      />

      <span
        class="absolute right-2.5 top-2.5 rounded-md bg-black/40 px-1.5 py-0.5 text-[10px] font-medium text-white/80 backdrop-blur-sm"
      >
        {{ cover?.media_type === 'video' || note.media === 'video' ? 'Video' : 'Photo' }}
      </span>
      <span
        v-if="extraCount"
        class="absolute bottom-2.5 right-2.5 rounded-md bg-black/40 px-1.5 py-0.5 text-[10px] font-medium text-white/80 backdrop-blur-sm"
      >
        +{{ extraCount }}
      </span>
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-2 p-4">
      <div class="absolute right-3 top-3 z-10">
        <!-- <ul v-if="note.tags?.length" class="flex min-w-0 flex-wrap gap-1.5">
          <li
            v-for="tag in note.tags.slice(0, view === 'list' ? 1 : 2)"
            :key="tag.id ?? tag.name"
            class="inline-flex items-center gap-1.5 rounded-md border border-line/70 bg-app/50 px-1.5 py-0.5 text-[10.5px] font-medium text-muted"
          >
            <span
              class="size-1.5 rounded-full"
              :style="{ backgroundColor: tag.color || 'var(--app-accent)' }"
              aria-hidden="true"
            />
            {{ tag.name }}
          </li>
          <li
            v-if="view === 'grid' && note.tags.length > 2"
            class="rounded-md px-1 py-0.5 text-[10.5px] text-muted/70"
          >
            +{{ note.tags.length - 2 }}
          </li>
        </ul> -->

        <div class="ml-auto flex shrink-0 items-center gap-1" @click.stop>
          

          <div class="relative">
            <button
              type="button"
              class="-m-2 rounded-md p-1  transition hover:bg-app/70 hover:text-ink"
              :aria-label="`Actions for ${note.title}`"
              :aria-expanded="menuOpen"
              @click.stop="menuOpen = !menuOpen"
            >
              <MoreHorizontal class="size-6" />
            </button>

            <div v-if="menuOpen" class="fixed inset-0 z-30" @click="menuOpen = false" />

            <div
              v-if="menuOpen"
              class="absolute right-0 z-40 mt-1 w-44 overflow-hidden rounded-lg border border-line bg-panel p-1 shadow-2xl shadow-black/40"
            >
              <button
                type="button"
                class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-muted transition hover:bg-panel-hover hover:text-ink"
                @click="menuOpen = false; $emit('open')"
              >
                <Pencil class="size-3.5" /> Edit
              </button>
              <button
                type="button"
                class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-muted transition hover:bg-panel-hover hover:text-ink"
                @click="menuOpen = false; $emit('toggle-pin')"
              >
                <PinOff v-if="note.pinned" class="size-3.5" />
                <Pin v-else class="size-3.5" />
                {{ note.pinned ? 'Unpin note' : 'Pin note' }}
              </button>
              <button
                v-if="note.status === 'active'"
                type="button"
                class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-muted transition hover:bg-panel-hover hover:text-ink"
                @click="menuOpen = false; $emit('archive')"
              >
                <Archive class="size-3.5" /> Move to archive
              </button>
              <button
                v-else-if="note.status === 'archived'"
                type="button"
                class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-muted transition hover:bg-panel-hover hover:text-ink"
                @click="menuOpen = false; $emit('restore')"
              >
                <Archive class="size-3.5" /> Restore note
              </button>
              <button
                v-if="note.status === 'active' || note.status === 'archived'"
                type="button"
                class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-danger transition hover:bg-danger/10"
                @click="menuOpen = false; $emit('trash')"
              >
                <Trash2 class="size-3.5" /> Move to trash
              </button>
              <button
                v-else-if="note.status === 'trash'"
                type="button"
                class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-danger transition hover:bg-danger/10"
                @click="menuOpen = false; $emit('restore')"
              >
                <Trash2 class="size-3.5" /> Restore note
              </button>
              <button
                v-if="note.status === 'trash'"
                type="button"
                class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-danger transition hover:bg-danger/10"
                @click="menuOpen = false; $emit('purge')"
              >
                <Trash2 class="size-3.5" /> Delete forever
              </button>
            </div>
          </div>
        </div>
      </div>

      <h3 class=" text-[15px] font-semibold leading-snug tracking-tight text-ink">
        {{ note.title }}
      </h3>

      <p
        class="whitespace-pre-line text-[13px] leading-relaxed text-muted"
  :class="view === 'list' ? 'line-clamp-1' : 'line-clamp-8'"
      >
        {{ note.excerpt }}
      </p>

      <div class="mt-auto flex items-center gap-3 pt-1 text-[11px] text-muted/90">
        <Pin
          v-if="note.pinned"
          class="size-5 fill-accent/20 text-accent"
          aria-label="Pinned"
        />
        <span>{{ formatDate(note.updatedAt) }}</span>
        <span class="size-1 rounded-full bg-line" aria-hidden="true" />
        <span class="inline-flex items-center gap-1">
          <Paperclip class="size-3" aria-hidden="true" />
          {{ note.attachmentCount }}
          <span class="sr-only">attachments</span>
        </span>
      </div>
    </div>
  </article>
</template>
