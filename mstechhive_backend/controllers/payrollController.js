import asyncHandler from '../middleware/asyncHandler.js';
import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';
import Leave from '../models/Leave.js';
import Holiday from '../models/Holiday.js';
import Payroll from '../models/Payroll.js';
import WorkStatus from '../models/WorkStatus.js';
import moment from 'moment';

// Helper to check if a Saturday is the second Saturday of the calendar month
const isSecondSaturdayOfMonth = (date) => {
  if (date.day() !== 6) return false;
  const dom = date.date();
  return dom > 7 && dom <= 14;
};

// Helper to calculate Sundays, 2nd Saturdays and Holidays in the salary cycle
const getCycleOffDays = (startDate, endDate, holidaysList) => {
  let sundaysCount = 0;
  let secondSaturdaysCount = 0;
  let holidaysCount = 0;
  
  const start = moment(startDate).startOf('day');
  const end = moment(endDate).endOf('day');
  const current = moment(start);
  
  while (current.isSameOrBefore(end)) {
    const dayOfWeek = current.day(); // 0 = Sunday, 6 = Saturday
    
    if (dayOfWeek === 0) {
      if (sundaysCount < 4) {
        sundaysCount++;
      }
    } else if (dayOfWeek === 6) {
      if (isSecondSaturdayOfMonth(current)) {
        if (secondSaturdaysCount < 1) {
          secondSaturdaysCount++;
        }
      }
    } else {
      // Check if it's a holiday in the list
      const dateStr = current.format('YYYY-MM-DD');
      const isHoliday = holidaysList.some(h => moment(h.date).format('YYYY-MM-DD') === dateStr);
      if (isHoliday) {
        holidaysCount++;
      }
    }
    current.add(1, 'day');
  }
  
  return {
    sundays: sundaysCount,
    secondSaturdays: secondSaturdaysCount,
    holidays: holidaysCount
  };
};

// Helper to get start and end dates of the cycle dynamically
const getCycleDates = async (year, month) => {
  const companySetting = await Settings.findOne({ key: 'companyDetails' });
  let startDate, endDate;
  
  if (companySetting && companySetting.value && companySetting.value.salaryCycleStartDate && companySetting.value.salaryCycleEndDate) {
    const sDate = moment(companySetting.value.salaryCycleStartDate);
    const eDate = moment(companySetting.value.salaryCycleEndDate);
    
    const sYear = sDate.year();
    const sMonth = sDate.month() + 1;
    
    // Calculate the difference in months
    const diffMonths = (year - sYear) * 12 + (month - sMonth);
    
    startDate = moment(sDate).add(diffMonths, 'months').startOf('day').toDate();
    endDate = moment(eDate).add(diffMonths, 'months').endOf('day').toDate();
  } else {
    // Default to calendar month
    startDate = moment(`${year}-${month}-01`, 'YYYY-MM-DD').startOf('month').toDate();
    endDate = moment(`${year}-${month}-01`, 'YYYY-MM-DD').endOf('month').toDate();
  }
  
  return { startDate, endDate };
};

// @desc    Generate Payroll for a month
// @route   POST /api/payroll/generate
// @access  Private (Admin)
export const generatePayroll = asyncHandler(async (req, res, next) => {
  const { month, year } = req.body; // month is 1-12

  if (!month || !year) {
    return res.status(400).json({ success: false, error: 'Please provide month and year' });
  }

  // Get dynamic cycle dates
  const { startDate, endDate } = await getCycleDates(year, month);
  const totalDaysInMonth = moment(endDate).diff(moment(startDate), 'days') + 1;

  // Get dynamic holidays in cycle
  const holidays = await Holiday.find({
    date: { $gte: startDate, $lte: endDate }
  });
  
  const { sundays, secondSaturdays, holidays: holidaysCount } = getCycleOffDays(startDate, endDate, holidays);
  const totalPaidHolidaysOff = sundays + secondSaturdays + holidaysCount;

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
      if (a.status === 'Half-Day') presentDays += 0.5;
      else presentDays += 1;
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
    let totalLeavesTaken = 0;

    leaves.forEach(leave => {
      const lStart = moment.max(moment(leave.startDate), moment(startDate));
      const lEnd = moment.min(moment(leave.endDate), moment(endDate));
      
      let currentL = moment(lStart);
      while (currentL.isSameOrBefore(lEnd)) {
        const dayOfWeek = currentL.day();
        const isSunday = dayOfWeek === 0;
        const isSecondSat = dayOfWeek === 6 && isSecondSaturdayOfMonth(currentL);
        const dateStr = currentL.format('YYYY-MM-DD');
        const isHoliday = holidays.some(h => moment(h.date).format('YYYY-MM-DD') === dateStr);
        
        if (!isSunday && !isSecondSat && !isHoliday) {
          if (totalLeavesTaken < 1) {
            paidLeavesCount++;
            totalLeavesTaken++;
          } else {
            unpaidLeavesCount++;
          }
        }
        currentL.add(1, 'day');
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
