import multer from 'multer'
import { isValidExtension, MAX_UPLOAD_SIZE } from '../utils/media.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_SIZE, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!isValidExtension(file.originalname)) {
      return callback(new Error('Unsupported file type. Allowed: JPG, PNG, GIF, WebP, AVIF, MP4, MOV, WebM'))
    }
    callback(null, true)
  },
})

export const singleAttachment = (req, res, next) => {
  upload.single('file')(req, res, (error) => {
    if (!error) return next()
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File is too large. Maximum allowed size is 100 MB' })
    }
    return res.status(400).json({ message: error.message || 'Upload failed' })
  })
}
