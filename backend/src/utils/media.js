import path from 'node:path'

const MB = 1024 * 1024

const ascii = (buffer, start, end) => buffer.toString('latin1', start, end)

const isFtyp = (buffer) => buffer.length >= 12 && ascii(buffer, 4, 8) === 'ftyp'

const matches = {
  jpeg: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b.length >= 8 && ascii(b, 0, 8) === '\x89PNG\r\n\x1a\n',
  gif: (b) => b.length >= 6 && ['GIF87a', 'GIF89a'].includes(ascii(b, 0, 6)),
  webp: (b) => b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP',
  avif: (b) => isFtyp(b) && ['avif', 'avis'].includes(ascii(b, 8, 12)),
  mp4: (b) =>
    isFtyp(b) && !['qt  ', 'avif', 'avis'].includes(ascii(b, 8, 12)),
  mov: (b) => isFtyp(b) && ascii(b, 8, 12) === 'qt  ',
  webm: (b) => b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,
}

export const FORMATS = [
  { ext: 'jpg', aliases: ['jpeg'], mime: 'image/jpeg', media: 'image', max: 10 * MB, matches: matches.jpeg },
  { ext: 'png', mime: 'image/png', media: 'image', max: 10 * MB, matches: matches.png },
  { ext: 'gif', mime: 'image/gif', media: 'image', max: 10 * MB, matches: matches.gif },
  { ext: 'webp', mime: 'image/webp', media: 'image', max: 10 * MB, matches: matches.webp },
  { ext: 'avif', mime: 'image/avif', media: 'image', max: 10 * MB, matches: matches.avif },
  { ext: 'mp4', mime: 'video/mp4', media: 'video', max: 100 * MB, matches: matches.mp4 },
  { ext: 'mov', mime: 'video/quicktime', media: 'video', max: 100 * MB, matches: matches.mov },
  { ext: 'webm', mime: 'video/webm', media: 'video', max: 100 * MB, matches: matches.webm },
]

export const MAX_UPLOAD_SIZE = Math.max(...FORMATS.map((format) => format.max))

export const ALLOWED_INPUT = FORMATS.map((format) => `${format.mime}`).join(',')

const extensions = new Set(FORMATS.flatMap((format) => [format.ext, ...(format.aliases ?? [])]))

export const isValidExtension = (filename) =>
  extensions.has(path.extname(String(filename ?? '')).slice(1).toLowerCase())

export const validateUpload = (file) => {
  if (!file?.buffer) throw new Error('No file was provided')

  const ext = path.extname(file.originalname ?? '').slice(1).toLowerCase()
  const format = FORMATS.find((item) => item.ext === ext || item.aliases?.includes(ext))
  if (!format) {
    throw new Error('Unsupported file type. Allowed: JPG, PNG, GIF, WebP, AVIF, MP4, MOV, WebM')
  }

  const declared = String(file.mimetype ?? '').toLowerCase()
  if (declared && declared !== 'application/octet-stream' && declared !== format.mime) {
    throw new Error(`File type does not match the ${format.ext.toUpperCase()} extension`)
  }

  if (!format.matches(file.buffer)) {
    throw new Error('File contents do not match the declared image or video type')
  }

  if (file.size > format.max) {
    const limit = format.max / MB
    throw new Error(`${format.media} files must be ${limit} MB or smaller`)
  }

  return {
    ext: format.ext,
    mime: format.mime,
    media: format.media,
    originalName: path.basename(file.originalname).replace(/[\r\n]/g, ' ').slice(0, 255),
  }
}
