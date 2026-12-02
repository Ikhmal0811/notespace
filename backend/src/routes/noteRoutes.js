import { Router } from 'express';
import {
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  setNoteTags,
  getNoteCounts,
  purgeNote,
} from '../controllers/noteController.js';

const router = Router();

router.get('/', getNotes);
router.get('/counts', getNoteCounts);
router.get('/:id', getNoteById);
router.post('/', createNote);
router.put('/:id', updateNote);
router.put('/:id/tags', setNoteTags);
router.delete('/:id', deleteNote);
router.delete('/:id/purge', purgeNote);

export default router;
