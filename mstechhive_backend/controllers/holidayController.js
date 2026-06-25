import asyncHandler from '../middleware/asyncHandler.js';
import Holiday from '../models/Holiday.js';

// @desc    Get all holidays
// @route   GET /api/holidays
// @access  Private
export const getHolidays = asyncHandler(async (req, res, next) => {
  const holidays = await Holiday.find().sort({ date: 1 });
  res.status(200).json({ success: true, count: holidays.length, data: holidays });
});

// @desc    Add a holiday
// @route   POST /api/holidays
// @access  Private (Admin)
export const addHoliday = asyncHandler(async (req, res, next) => {
  const { date, name, description } = req.body;

  if (!date || !name) {
    return res.status(400).json({ success: false, error: 'Please provide date and name' });
  }

  const existing = await Holiday.findOne({ date: new Date(date) });
  if (existing) {
    return res.status(400).json({ success: false, error: 'A holiday on this date already exists' });
  }

  const holiday = await Holiday.create({
    date: new Date(date),
    name,
    description,
    createdBy: req.employee._id
  });

  res.status(201).json({ success: true, data: holiday });
});

// @desc    Delete a holiday
// @route   DELETE /api/holidays/:id
// @access  Private (Admin)
export const deleteHoliday = asyncHandler(async (req, res, next) => {
  const holiday = await Holiday.findById(req.params.id);

  if (!holiday) {
    return res.status(404).json({ success: false, error: 'Holiday not found' });
  }

  await holiday.deleteOne();
  res.status(200).json({ success: true, data: {} });
});
