import { createApiClient } from './http.js'

const client = createApiClient('/api/tags')

const tagsApi = {
  list: () => client.get(''),
  create: (name, color) => client.post('', { name, color }),
  rename: (id, name) => client.put(`/${id}`, { name }),
  setColor: (id, color, name) => client.put(`/${id}`, { name, color }),
  remove: (id) => client.delete(`/${id}`),
}

export default tagsApi
