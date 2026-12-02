import { createApiClient } from './http.js'

const client = createApiClient('/api/notes')

const attachmentsApi = {
  list: (noteId) => client.get(`/${noteId}/attachments`),
  upload: (noteId, file) => {
    const form = new FormData()
    form.append('file', file)
    return client.upload(`/${noteId}/attachments`, form)
  },
  remove: (noteId, attachmentId) =>
    client.delete(`/${noteId}/attachments/${attachmentId}`),
}

export default attachmentsApi
