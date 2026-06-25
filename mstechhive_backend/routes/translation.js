import express from 'express';
import { translate, translateBatch } from '../controllers/translationController.js';

const router = express.Router();

// Public routes (no auth required for translation)
router.post('/', translate);
router.post('/batch', translateBatch);

export default router;

