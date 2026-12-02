import { createApiClient } from './http.js'

const client = createApiClient('/api/notes')

const notesApi = {
  list: () => client.get(''),
  get: (id) => client.get(`/${id}`),
  create: (payload) => client.post('', payload),
  update: (id, payload) => client.put(`/${id}`, payload),
  updateTags: (id, tagIds) => client.put(`/${id}/tags`, { tag_ids: tagIds }),
  trash: (id) => client.delete(`/${id}`),
}

export default notesApi
