import { ref } from 'vue'
import tagsApi from '../services/tagsApi.js'
import { useNotes } from './useNotes.js'

const tags = ref([])
const loading = ref(false)
const error = ref('')
const activeTagId = ref(null)


export function useTags() {
  const { load: loadNotes } = useNotes()

  const load = async ({ silent = false } = {}) => {
    if (!silent) loading.value = true
    error.value = ''
    try {
      tags.value = await tagsApi.list()
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  const refresh = async () => {
    await Promise.all([load({ silent: true }), loadNotes({ silent: true })])
  }

  const runAction = async (action) => {
    error.value = ''
    try {
      const result = await action()
      await refresh()
      return result
    } catch (err) {
      error.value = err.message
      throw err
    }
  }

  const create = (name, color) => runAction(() => tagsApi.create(name, color))
  const rename = (id, name) => runAction(() => tagsApi.rename(id, name))

  const setColor = (id, color, name) =>
  runAction(() => tagsApi.setColor(id, color, name))

  const remove = (id) =>
    runAction(async () => {
      const result = await tagsApi.remove(id)
      if (String(activeTagId.value) === String(id)) activeTagId.value = null
      return result
    })

  const select = (id) => {
    activeTagId.value = String(activeTagId.value) === String(id) ? null : String(id)
  }

  const clearSelection = () => {
    activeTagId.value = null
  }

  return {
    tags,
    loading,
    error,
    activeTagId,
    load,
    create,
    rename,
    remove,
    setColor,
    select,
    clearSelection,
  }
}
