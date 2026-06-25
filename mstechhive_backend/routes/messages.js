import express from 'express';
import multer from 'multer';
import { sendMessage, getConversation, editMessage, deleteMessage, reactMessage } from '../controllers/messageController.js';
import { protect } from '../middleware/employeeAuth.js';

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB limit per file for chat attachments
});

router.use(protect);

router.route('/')
  .post(upload.array('files', 10), sendMessage); // Accept up to 10 files

router.route('/:userId')
  .get(getConversation);

router.route('/:id/edit')
  .put(editMessage);

router.route('/:id/delete')
  .delete(deleteMessage);

router.route('/:id/react')
  .post(reactMessage);

export default router;

