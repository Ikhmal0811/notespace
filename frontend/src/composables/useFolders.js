import { ref } from 'vue'
import foldersApi from '../services/foldersApi.js'
import { useNotes } from './useNotes.js'

const folders = ref([])
const loading = ref(false)
const error = ref('')
const activeFolderId = ref(null)

export function useFolders() {
  const { load: loadNotes } = useNotes()

  const load = async ({ silent = false } = {}) => {
    if (!silent) loading.value = true
    error.value = ''
    try {
      folders.value = await foldersApi.list()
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

  const create = (name) => runAction(() => foldersApi.create(name))
  const rename = (id, name) => runAction(() => foldersApi.rename(id, name))

  const remove = (id) =>
    runAction(async () => {
      const result = await foldersApi.remove(id)
      if (String(activeFolderId.value) === String(id)) activeFolderId.value = null
      return result
    })

  const select = (id) => {
    activeFolderId.value = String(activeFolderId.value) === String(id) ? null : String(id)
  }

  const clearSelection = () => {
    activeFolderId.value = null
  }

  return {
    folders,
    loading,
    error,
    activeFolderId,
    load,
    create,
    rename,
    remove,
    select,
    clearSelection,
  }
}
