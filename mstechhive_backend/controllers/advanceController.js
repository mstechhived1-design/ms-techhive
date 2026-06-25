import AdvancePayment from '../models/AdvancePayment.js';

export const requestAdvance = async (req, res) => {
  try {
    const { amount, reason } = req.body;
    const employeeId = req.employee._id;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid amount is required' });
    }
    if (!reason) {
      return res.status(400).json({ success: false, message: 'Reason is required' });
    }

    const advance = new AdvancePayment({
      employeeId,
      amount,
      reason
    });

    await advance.save();

    res.status(201).json({
      success: true,
      message: 'Advance payment requested successfully',
      advance
    });
  } catch (error) {
    console.error('Request Advance Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getMyAdvances = async (req, res) => {
  try {
    const employeeId = req.employee._id;
    const advances = await AdvancePayment.find({ employeeId }).sort({ requestDate: -1 });

    res.json({
      success: true,
      advances
    });
  } catch (error) {
    console.error('Get My Advances Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getAllAdvances = async (req, res) => {
  try {
    const advances = await AdvancePayment.find()
      .populate('employeeId', 'firstName lastName email department')
      .sort({ requestDate: -1 });

    res.json({
      success: true,
      advances
    });
  } catch (error) {
    console.error('Get All Advances Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const updateAdvanceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminRemarks } = req.body;

    const validStatuses = ['Pending', 'Approved', 'Rejected', 'Deducted'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const advance = await AdvancePayment.findById(id);
    if (!advance) {
      return res.status(404).json({ success: false, message: 'Advance payment not found' });
    }

    advance.status = status;
    if (adminRemarks !== undefined) advance.adminRemarks = adminRemarks;

    await advance.save();
    await advance.populate('employeeId', 'firstName lastName email');

    res.json({
      success: true,
      message: `Advance payment marked as ${status}`,
      advance
    });
  } catch (error) {
    console.error('Update Advance Status Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
