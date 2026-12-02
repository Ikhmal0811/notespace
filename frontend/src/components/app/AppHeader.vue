<script setup>
import { Menu, Plus, Search } from 'lucide-vue-next'

defineProps({
  title: { type: String, required: true },
  count: { type: Number, default: 0 },
  helper: { type: String, default: '' },
})

defineEmits(['open-sidebar', 'create'])

const search = defineModel('search', { type: String, default: '' })
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-line bg-app/85 backdrop-blur-md">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-6 lg:px-8">
      <button
        type="button"
        class="-ml-1 rounded-lg p-2 text-muted transition hover:bg-panel hover:text-ink lg:hidden"
        aria-label="Open navigation"
        @click="$emit('open-sidebar')"
      >
        <Menu class="size-5" />
      </button>

      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <h1 class="truncate text-xl font-semibold tracking-tight sm:text-[22px]">
            {{ title }}
          </h1>
          <span
            class="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold tabular-nums text-accent"
          >
            {{ count }}
          </span>
        </div>
        <p class="mt-0.5 hidden text-xs text-muted sm:block">{{ helper }}</p>
      </div>

      <div class="order-last flex w-full items-center gap-2 sm:order-none sm:ml-auto sm:w-auto">
        <label class="relative flex-1 sm:w-56 lg:w-72">
          <span class="sr-only">Search notes</span>
          <Search
            class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            v-model="search"
            type="search"
            placeholder="Search title or content…"
            class="w-full rounded-lg border border-line bg-panel py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted/80 transition focus:border-accent/60 focus:bg-panel-hover focus:outline-none"
          />
        </label>

        <button
          type="button"
          class="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white transition hover:brightness-110 active:brightness-95"
          @click="$emit('create')"
        >
          <Plus class="size-4" aria-hidden="true" />
          <span class="hidden sm:inline">Create note</span>
        </button>
      </div>
    </div>
  </header>
</template>
