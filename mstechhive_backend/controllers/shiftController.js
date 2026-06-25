import Shift from '../models/Shift.js';

// @desc    Get all shifts
// @route   GET /api/shifts
// @access  Private (Admin/HR)
export const getShifts = async (req, res) => {
  try {
    const shifts = await Shift.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: shifts.length, data: shifts });
  } catch (error) {
    console.error('Error in getShifts:', error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Create new shift
// @route   POST /api/shifts
// @access  Private (Admin)
export const createShift = async (req, res) => {
  try {
    const shift = await Shift.create(req.body);
    res.status(201).json({ success: true, data: shift });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: 'Shift name already exists' });
    }
    console.error('Error in createShift:', error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Update shift
// @route   PUT /api/shifts/:id
// @access  Private (Admin)
export const updateShift = async (req, res) => {
  try {
    const shift = await Shift.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!shift) {
      return res.status(404).json({ success: false, error: 'Shift not found' });
    }

    res.status(200).json({ success: true, data: shift });
  } catch (error) {
    console.error('Error in updateShift:', error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Delete shift
// @route   DELETE /api/shifts/:id
// @access  Private (Admin)
export const deleteShift = async (req, res) => {
  try {
    const shift = await Shift.findByIdAndDelete(req.params.id);

    if (!shift) {
      return res.status(404).json({ success: false, error: 'Shift not found' });
    }

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    console.error('Error in deleteShift:', error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

import Employee from '../models/Employee.js';

// @desc    Assign shift to employee
// @route   POST /api/shifts/assign
// @access  Private (Admin/HR)
export const assignShiftToEmployee = async (req, res) => {
  try {
    const { employeeId, shiftId } = req.body;
    
    if (!employeeId || !shiftId) {
      return res.status(400).json({ success: false, error: 'Please provide both employee ID and shift ID' });
    }

    const employee = await Employee.findByIdAndUpdate(
      employeeId,
      { shift: shiftId },
      { new: true }
    );

    if (!employee) {
      return res.status(404).json({ success: false, error: 'Employee not found' });
    }

    res.status(200).json({ success: true, data: employee });
  } catch (error) {
    console.error('Error assigning shift:', error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
