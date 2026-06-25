import Overtime from '../models/Overtime.js';

export const logOvertime = async (req, res) => {
  try {
    const { date, hours, description } = req.body;
    const employeeId = req.employee._id;

    if (!date || !hours || !description) {
      return res.status(400).json({ success: false, message: 'Date, hours, and description are required' });
    }

    const overtime = new Overtime({
      employeeId,
      date,
      hours,
      description
    });

    await overtime.save();

    res.status(201).json({
      success: true,
      message: 'Overtime logged successfully',
      overtime
    });
  } catch (error) {
    console.error('Log Overtime Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getMyOvertime = async (req, res) => {
  try {
    const employeeId = req.employee._id;
    const overtimes = await Overtime.find({ employeeId }).sort({ date: -1 });

    res.json({
      success: true,
      overtimes
    });
  } catch (error) {
    console.error('Get My Overtime Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getAllOvertime = async (req, res) => {
  try {
    const overtimes = await Overtime.find()
      .populate('employeeId', 'firstName lastName email department')
      .sort({ date: -1 });

    res.json({
      success: true,
      overtimes
    });
  } catch (error) {
    console.error('Get All Overtime Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const updateOvertimeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminRemarks } = req.body;

    const validStatuses = ['Pending', 'Approved', 'Rejected', 'Paid'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const overtime = await Overtime.findById(id);
    if (!overtime) {
      return res.status(404).json({ success: false, message: 'Overtime log not found' });
    }

    overtime.status = status;
    if (adminRemarks !== undefined) overtime.adminRemarks = adminRemarks;

    await overtime.save();
    await overtime.populate('employeeId', 'firstName lastName email');

    res.json({
      success: true,
      message: `Overtime marked as ${status}`,
      overtime
    });
  } catch (error) {
    console.error('Update Overtime Status Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
