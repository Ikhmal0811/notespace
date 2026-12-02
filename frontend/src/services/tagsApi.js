import { createApiClient } from './http.js'

const client = createApiClient('/api/tags')

const tagsApi = {
  list: () => client.get(''),
  create: (name, color) => client.post('', { name, color }),
  rename: (id, name) => client.put(`/${id}`, { name }),
  remove: (id) => client.delete(`/${id}`),
}

export default tagsApi
