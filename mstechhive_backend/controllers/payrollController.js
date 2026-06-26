import asyncHandler from '../middleware/asyncHandler.js';
import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';
import Leave from '../models/Leave.js';
import Holiday from '../models/Holiday.js';
import Payroll from '../models/Payroll.js';
import WorkStatus from '../models/WorkStatus.js';
import moment from 'moment';

// Helper to calculate Sundays and 2nd Saturdays in a month
const getWeekendsOff = (year, month) => {
  let count = 0;
  const daysInMonth = moment(`${year}-${month}`, 'YYYY-MM').daysInMonth();
  let saturdayCount = 0;

  for (let i = 1; i <= daysInMonth; i++) {
    const d = moment(`${year}-${month}-${i}`, 'YYYY-MM-D');
    const dayOfWeek = d.day(); // 0 is Sunday, 6 is Saturday

    if (dayOfWeek === 0) {
      count++; // Sunday
    } else if (dayOfWeek === 6) {
      saturdayCount++;
      if (saturdayCount === 2) {
        count++; // 2nd Saturday
      }
    }
  }
  return count;
};

// @desc    Generate Payroll for a month
// @route   POST /api/payroll/generate
// @access  Private (Admin)
export const generatePayroll = asyncHandler(async (req, res, next) => {
  const { month, year } = req.body; // month is 1-12

  if (!month || !year) {
    return res.status(400).json({ success: false, error: 'Please provide month and year' });
  }

  const startDate = moment(`${year}-${month}-01`, 'YYYY-MM-DD').startOf('month').toDate();
  const endDate = moment(`${year}-${month}-01`, 'YYYY-MM-DD').endOf('month').toDate();
  const totalDaysInMonth = moment(`${year}-${month}`, 'YYYY-MM').daysInMonth();

  // Get dynamic holidays
  const holidays = await Holiday.find({
    date: { $gte: startDate, $lte: endDate }
  });
  
  const weekendsOffCount = getWeekendsOff(year, month);
  const totalPaidHolidaysOff = weekendsOffCount + holidays.length;

  // Get active employees
  const employees = await Employee.find({ status: { $in: ['active', 'Active'] } });
  const payrollsCreated = [];

  for (const emp of employees) {
    // Get Attendance
    const attendances = await Attendance.find({
      employeeId: emp._id,
      date: { $gte: startDate, $lte: endDate }
    });

    // Get Work Statuses
    const workStatuses = await WorkStatus.find({
      employeeId: emp._id,
      date: { $gte: startDate, $lte: endDate }
    });

    const workStatusMap = {};
    workStatuses.forEach(ws => {
      const dateStr = moment(ws.date).format('YYYY-MM-DD');
      workStatusMap[dateStr] = ws;
    });

    let presentDays = 0;
    attendances.forEach(a => {
      const dateStr = moment(a.date).format('YYYY-MM-DD');
      const ws = workStatusMap[dateStr];
      // Only count day if work progress is >= 35%
      const isProgressSufficient = ws && ws.workProgressPercent >= 35;

      if (isProgressSufficient) {
        if (a.status === 'Present') presentDays += 1;
        else if (a.status === 'Half-Day') presentDays += 0.5;
      }
    });

    // Get Leaves
    const leaves = await Leave.find({
      employeeId: emp._id,
      status: 'Approved',
      startDate: { $lte: endDate },
      endDate: { $gte: startDate }
    });

    let paidLeavesCount = 0;
    let unpaidLeavesCount = 0;
    let sickLeaveUsed = 0;

    leaves.forEach(leave => {
      // Calculate overlapping days in current month
      const lStart = moment.max(moment(leave.startDate), moment(startDate));
      const lEnd = moment.min(moment(leave.endDate), moment(endDate));
      const days = lEnd.diff(lStart, 'days') + 1;

      if (days > 0) {
        if (leave.type === 'Sick') {
          // 1 paid sick leave per month
          for (let i = 0; i < days; i++) {
            if (sickLeaveUsed < 1) {
              paidLeavesCount++;
              sickLeaveUsed++;
            } else {
              unpaidLeavesCount++;
            }
          }
        } else {
          // Other leaves are unpaid by default unless specified differently
          unpaidLeavesCount += days;
        }
      }
    });

    // Final calculations
    const baseSalary = emp.baseSalary || 0;
    const monthlyBonus = emp.salaryStructure?.monthlyBonus || 0;
    const dailyWage = baseSalary / totalDaysInMonth;
    
    // Total Payable Days
    // Payable days = present days + paid holidays + paid leaves
    let totalPayableDays = presentDays + totalPaidHolidaysOff + paidLeavesCount;
    if (totalPayableDays > totalDaysInMonth) {
      totalPayableDays = totalDaysInMonth;
    }

    const calculatedSalary = Math.round(totalPayableDays * dailyWage) + monthlyBonus;

    // Save or update Payroll record
    const payroll = await Payroll.findOneAndUpdate(
      { employeeId: emp._id, month, year },
      {
        baseSalary,
        monthlyBonus,
        totalDaysInMonth,
        presentDays,
        paidHolidays: totalPaidHolidaysOff,
        paidLeaves: paidLeavesCount,
        unpaidLeaves: unpaidLeavesCount,
        totalPayableDays,
        calculatedSalary,
        generatedBy: req.employee._id
      },
      { new: true, upsert: true }
    );

    payrollsCreated.push(payroll);
  }

  res.status(200).json({
    success: true,
    message: `Generated payroll for ${payrollsCreated.length} employees`,
    data: payrollsCreated
  });
});

// @desc    Get Payroll Records
// @route   GET /api/payroll
// @access  Private (Admin / Employee)
export const getPayrolls = asyncHandler(async (req, res, next) => {
  const { month, year, employeeId } = req.query;
  let query = {};

  if (req.employee.role !== 'admin') {
    query.employeeId = req.employee._id;
  } else if (employeeId) {
    query.employeeId = employeeId;
  }

  if (month) query.month = parseInt(month);
  if (year) query.year = parseInt(year);

  const payrolls = await Payroll.find(query)
    .populate('employeeId', 'firstName lastName empId department baseSalary status')
    .sort({ year: -1, month: -1 });

  // Filter out payroll records of deleted or inactive/former employees
  const activePayrolls = payrolls.filter(p => {
    if (!p.employeeId) return false;
    const status = p.employeeId.status ? p.employeeId.status.toLowerCase() : '';
    return status === 'active';
  });

  res.status(200).json({
    success: true,
    count: activePayrolls.length,
    data: activePayrolls
  });
});
