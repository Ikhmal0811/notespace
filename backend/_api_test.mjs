const BASE = 'http://localhost:5000'
const json = async (res) => {
  const text = await res.text()
  try { return JSON.parse(text) } catch { return text }
}
const form = (bytes, name, type) => {
  const data = new FormData()
  data.append('file', new Blob([bytes], { type }), name)
  return data
}
const post = async (id, bytes, name, type) => {
  const res = await fetch(`${BASE}/api/notes/${id}/attachments`, {
    method: 'POST', body: form(bytes, name, type),
  })
  return { status: res.status, body: await json(res) }
}

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)
const webm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(128, 0)])
const bigPng = Buffer.concat([png, Buffer.alloc(10 * 1024 * 1024, 0)])

const created = await fetch(`${BASE}/api/notes`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'Attachment API test' }),
})
const note = await json(created)
console.log('create note:', created.status, note.id)

const image = await post(note.id, png, 'photo.png', 'image/png')
console.log('valid image:', image.status, JSON.stringify(image.body))

const video = await post(note.id, webm, 'clip.webm', 'video/webm')
console.log('valid video:', video.status, JSON.stringify(video.body))

console.log('bad extension:', JSON.stringify(await post(note.id, png, 'notes.txt', 'image/png')))
console.log('fake image:', JSON.stringify(await post(note.id, Buffer.from('hello world'), 'fake.png', 'image/png')))
console.log('mime mismatch:', JSON.stringify(await post(note.id, png, 'photo.png', 'video/mp4')))
const oversized = await post(note.id, bigPng, 'huge.png', 'image/png')
console.log('oversized:', oversized.status, JSON.stringify(oversized.body))

const listed = await fetch(`${BASE}/api/notes/${note.id}/attachments`)
console.log('list:', listed.status, (await json(listed)).map((a) => `${a.media_type}:${a.original_name}:${a.url}`))

const served = await fetch(`${BASE}${image.body.url}`)
console.log('serve file:', served.status, served.headers.get('content-type'), served.headers.get('x-content-type-options'))

const notes = await json(await fetch(`${BASE}/api/notes`))
console.log('note has attachments:', notes.find((n) => n.id === note.id)?.attachments?.length)

const deleted = await fetch(`${BASE}/api/notes/${note.id}/attachments/${image.body.id}`, { method: 'DELETE' })
console.log('delete:', deleted.status, JSON.stringify(await json(deleted)))
console.log('deleted file:', (await fetch(`${BASE}${image.body.url}`)).status)
console.log('remaining:', (await json(await fetch(`${BASE}/api/notes/${note.id}/attachments`))).length)
console.log('note attachment count:', notes.find((n) => n.id === note.id)?.attachments?.length)
