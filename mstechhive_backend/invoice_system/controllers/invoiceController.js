import Invoice from '../models/Invoice.js';
import InvoiceSettings from '../models/InvoiceSettings.js';
import Template from '../models/Template.js';
import asyncHandler from '../../middleware/asyncHandler.js';

// @desc    Get all invoices
// @route   GET /api/invoices
// @access  Private/Admin
export const getInvoices = asyncHandler(async (req, res) => {
  const invoices = await Invoice.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, data: invoices });
});

// @desc    Get single invoice
// @route   GET /api/invoices/:id
// @access  Private/Admin
export const getInvoiceById = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    return res.status(404).json({ success: false, error: 'Invoice not found' });
  }
  res.status(200).json({ success: true, data: invoice });
});

// @desc    Create new invoice
// @route   POST /api/invoices
// @access  Private/Admin
export const createInvoice = asyncHandler(async (req, res) => {
  req.body.createdByUser = req.user.id;
  
  // Calculate totals if not provided correctly (backend validation)
  let subtotal = 0;
  if (req.body.items && req.body.items.length > 0) {
    req.body.items.forEach(item => {
      subtotal += Number(item.amount) || 0;
    });
  }
  
  const invoice = await Invoice.create({
    ...req.body,
    subtotal: subtotal || req.body.subtotal,
    grandTotal: (subtotal || req.body.subtotal) + (req.body.cgst || 0) + (req.body.sgst || 0) + (req.body.igst || 0),
  });
  
  res.status(201).json({ success: true, data: invoice });
});

// @desc    Update invoice
// @route   PUT /api/invoices/:id
// @access  Private/Admin
export const updateInvoice = asyncHandler(async (req, res) => {
  let invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    return res.status(404).json({ success: false, error: 'Invoice not found' });
  }

  // Calculate totals if items are updated
  if (req.body.items) {
    let subtotal = 0;
    req.body.items.forEach(item => {
      subtotal += Number(item.amount) || 0;
    });
    req.body.subtotal = subtotal;
    req.body.grandTotal = subtotal + (req.body.cgst || invoice.cgst) + (req.body.sgst || invoice.sgst) + (req.body.igst || invoice.igst);
  }

  invoice = await Invoice.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({ success: true, data: invoice });
});

// @desc    Delete invoice
// @route   DELETE /api/invoices/:id
// @access  Private/Admin
export const deleteInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    return res.status(404).json({ success: false, error: 'Invoice not found' });
  }
  await invoice.deleteOne();
  res.status(200).json({ success: true, data: {} });
});

// @desc    Get invoice settings
// @route   GET /api/invoices/settings/current
// @access  Private/Admin
export const getSettings = asyncHandler(async (req, res) => {
  let settings = await InvoiceSettings.findOne();
  if (!settings) {
    // Create default if not exists
    settings = await InvoiceSettings.create({});
  }
  res.status(200).json({ success: true, data: settings });
});

// @desc    Update invoice settings
// @route   PUT /api/invoices/settings/current
// @access  Private/Admin
export const updateSettings = asyncHandler(async (req, res) => {
  let settings = await InvoiceSettings.findOne();
  if (!settings) {
    settings = await InvoiceSettings.create(req.body);
  } else {
    settings = await InvoiceSettings.findOneAndUpdate({}, req.body, {
      new: true,
      runValidators: true
    });
  }
  res.status(200).json({ success: true, data: settings });
});
