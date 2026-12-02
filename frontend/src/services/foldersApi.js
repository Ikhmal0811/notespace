import { createApiClient } from './http.js'

const client = createApiClient('/api/folders')

const foldersApi = {
  list: () => client.get(''),
  create: (name) => client.post('', { name }),
  rename: (id, name) => client.put(`/${id}`, { name }),
  remove: (id) => client.delete(`/${id}`),
}

export default foldersApi
