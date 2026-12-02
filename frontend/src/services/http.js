const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

async function request(baseUrl, path, { method = 'GET', body, form } = {}) {
  let response
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: form ? undefined : body ? { 'Content-Type': 'application/json' } : undefined,
      body: form ?? (body ? JSON.stringify(body) : undefined),
    })
  } catch {
    throw new Error('Cannot reach the API server. Check that the backend is running.')
  }

  const text = await response.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }

  if (!response.ok) {
    const error = new Error(
      response.status === 502
        ? 'Cannot reach the API server. Check that the backend is running.'
        : data?.message || `Request failed (${response.status})`
    )
    error.status = response.status
    throw error
  }

  return data
}

export function createApiClient(baseUrl) {
  const apiUrl = `${API_BASE_URL}${baseUrl}`

  return {
    get: (path = '') => request(apiUrl, path),
    post: (path = '', body) => request(apiUrl, path, { method: 'POST', body }),
    put: (path, body) => request(apiUrl, path, { method: 'PUT', body }),
    delete: (path) => request(apiUrl, path, { method: 'DELETE' }),
    upload: (path, formData) => request(apiUrl, path, { method: 'POST', form: formData }),
  }
}