import WorkStatus from '../models/WorkStatus.js';
import Employee from '../models/Employee.js';

export const submitMorningPlan = async (req, res) => {
  try {
    const { morningPlan, goals } = req.body;
    const employeeId = req.employee._id;

    if (!morningPlan || morningPlan.trim() === '') {
      return res.status(400).json({ success: false, message: 'Morning plan is required' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let workStatus = await WorkStatus.findOne({ employeeId, date: today });

    if (workStatus) {
      workStatus.morningPlan = morningPlan;
      if (goals !== undefined) workStatus.goals = goals;
      workStatus.morningSubmittedAt = new Date();
    } else {
      workStatus = new WorkStatus({
        employeeId,
        date: today,
        morningPlan,
        goals: goals || '',
        morningSubmittedAt: new Date(),
      });
    }

    await workStatus.save();

    res.json({
      success: true,
      message: 'Morning plan submitted successfully',
      workStatus,
    });
  } catch (error) {
    console.error('Submit Morning Plan Error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit morning plan', error: error.message });
  }
};

export const submitEveningReport = async (req, res) => {
  try {
    const { eveningReport, completedWork, challenges, supportNeeded, tomorrowPlan } = req.body;
    const employeeId = req.employee._id;

    if (!eveningReport || eveningReport.trim() === '') {
      return res.status(400).json({ success: false, message: 'Evening report is required' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let workStatus = await WorkStatus.findOne({ employeeId, date: today });

    if (workStatus) {
      workStatus.eveningReport = eveningReport;
      if (completedWork !== undefined) workStatus.completedWork = completedWork;
      if (challenges !== undefined) workStatus.challenges = challenges;
      if (supportNeeded !== undefined) workStatus.supportNeeded = supportNeeded;
      if (tomorrowPlan !== undefined) workStatus.tomorrowPlan = tomorrowPlan;
      workStatus.eveningSubmittedAt = new Date();
    } else {
      workStatus = new WorkStatus({
        employeeId,
        date: today,
        eveningReport,
        completedWork: completedWork || '',
        challenges: challenges || '',
        supportNeeded: supportNeeded || '',
        tomorrowPlan: tomorrowPlan || '',
        eveningSubmittedAt: new Date(),
      });
    }

    await workStatus.save();

    res.json({
      success: true,
      message: 'Evening report submitted successfully',
      workStatus,
    });
  } catch (error) {
    console.error('Submit Evening Report Error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit evening report', error: error.message });
  }
};

export const getMyWorkStatus = async (req, res) => {
  try {
    const employeeId = req.employee._id;
    const { date, month, year } = req.query;

    const filter = { employeeId };

    if (date) {
      const queryDate = new Date(date);
      queryDate.setHours(0, 0, 0, 0);
      filter.date = queryDate;
    } else if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      endDate.setHours(23, 59, 59, 999);
      filter.date = { $gte: startDate, $lte: endDate };
    } else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      filter.date = today;
    }

    const workStatuses = await WorkStatus.find(filter).sort({ date: -1 });

    res.json({
      success: true,
      count: workStatuses.length,
      workStatuses,
    });
  } catch (error) {
    console.error('Get My Work Status Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch work status', error: error.message });
  }
};

export const getAllWorkStatus = async (req, res) => {
  try {
    const { date } = req.query;
    let queryDate = new Date();
    if (date) {
      queryDate = new Date(date);
    }
    queryDate.setHours(0, 0, 0, 0);

    const workStatuses = await WorkStatus.find({ date: queryDate })
      .populate('employeeId', 'firstName lastName email position department')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      date: queryDate,
      count: workStatuses.length,
      workStatuses,
    });
  } catch (error) {
    console.error('Get All Work Status Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch work statuses', error: error.message });
  }
};

export const addAdminFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { feedback, rating, context, productivityScore, workProgressPercent } = req.body;

    const workStatus = await WorkStatus.findById(id);

    if (!workStatus) {
      return res.status(404).json({ success: false, message: 'Work status not found' });
    }

    const existingFeedbackIndex = workStatus.feedbacks.findIndex(f => f.context === context);

    if (existingFeedbackIndex >= 0) {
      workStatus.feedbacks[existingFeedbackIndex].message = feedback;
      if (rating) workStatus.feedbacks[existingFeedbackIndex].rating = rating;
      workStatus.feedbacks[existingFeedbackIndex].createdAt = new Date();
    } else {
      workStatus.feedbacks.push({ context, message: feedback, rating });
    }

    if (productivityScore !== undefined) {
      workStatus.productivityScore = productivityScore;
    }

    if (workProgressPercent !== undefined) {
      workStatus.workProgressPercent = workProgressPercent;
    }

    workStatus.adminFeedback = feedback;
    await workStatus.save();
    await workStatus.populate('employeeId', 'firstName lastName email');

    res.json({
      success: true,
      message: 'Feedback submitted successfully',
      workStatus
    });
  } catch (error) {
    console.error('Add Admin Feedback Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
