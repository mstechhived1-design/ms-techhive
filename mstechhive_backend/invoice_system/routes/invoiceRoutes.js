import express from 'express';
import {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  getSettings,
  updateSettings
} from '../controllers/invoiceController.js';
import { protect, admin } from '../../middleware/auth.js';

const router = express.Router();

// All invoice routes require admin access
router.use(protect);
router.use(admin);

// Settings routes
router.route('/settings/current')
  .get(getSettings)
  .put(updateSettings);

// Invoice routes
router.route('/')
  .get(getInvoices)
  .post(createInvoice);

router.route('/:id')
  .get(getInvoiceById)
  .put(updateInvoice)
  .delete(deleteInvoice);

export default router;
