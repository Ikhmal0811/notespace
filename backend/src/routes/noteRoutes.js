import { Router } from 'express';
import {
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  setNoteTags,
} from '../controllers/noteController.js';

const router = Router();

router.get('/', getNotes);
router.get('/:id', getNoteById);
router.post('/', createNote);
router.put('/:id', updateNote);
router.put('/:id/tags', setNoteTags);
router.delete('/:id', deleteNote);

export default router;
