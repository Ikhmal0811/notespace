import { Router } from 'express'
import { singleAttachment } from '../middleware/upload.js'
import {
  listAttachments,
  createAttachment,
  deleteAttachment,
} from '../controllers/attachmentController.js'

const router = Router({ mergeParams: true })

router.get('/', listAttachments)
router.post('/', singleAttachment, createAttachment)
router.delete('/:attachmentId', deleteAttachment)

export default router
