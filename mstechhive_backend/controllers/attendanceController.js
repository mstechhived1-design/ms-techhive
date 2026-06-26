import asyncHandler from '../middleware/asyncHandler.js';
import Attendance from '../models/Attendance.js';
import Settings from '../models/Settings.js';
import Employee from '../models/Employee.js';

// Haversine formula to calculate distance in meters
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
};

// @desc    Check-In
// @route   POST /api/attendance/check-in
// @access  Private (Employee)
export const checkIn = asyncHandler(async (req, res, next) => {
  const { latitude, longitude, address } = req.body;
  const employee = req.employee; // From protect middleware

  // 1. Validate if already checked in today
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const existingAttendance = await Attendance.findOne({
    employeeId: employee._id,
    date: { $gte: startOfDay, $lte: endOfDay }
  });

  if (existingAttendance) {
    return res.status(400).json({ success: false, error: 'Already checked in for today' });
  }

  // 2. Geofence Check (if not WFH)
  let verified = true;
  let workMode = employee.isWFH ? 'REMOTE' : 'OFFICE';

  if (!employee.isWFH) {
    if (!latitude || !longitude) {
      return res.status(400).json({ success: false, error: 'Location coordinates are required for Office Check-In' });
    }

    const companySetting = await Settings.findOne({ key: 'companyDetails' });
    if (companySetting && companySetting.value) {
      const { latitude: officeLat, longitude: officeLng, maxDistance: allowedRadius } = companySetting.value;
      if (officeLat && officeLng) {
        const distance = calculateDistance(latitude, longitude, officeLat, officeLng);

        if (distance > (allowedRadius || 200)) { // default 200 meters
          return res.status(403).json({ 
            success: false, 
            error: `You are too far from the office. Distance: ${Math.round(distance)}m. Allowed: ${allowedRadius || 200}m.` 
          });
        }
      }
    } else {
      // Office location not configured, skip strict geofencing but mark unverified?
      // For now, allow it to pass but maybe log it.
    }
  }

  // 3. Photo Check
  let photoUrl = null;
  if (req.file) {
    photoUrl = req.file.path;
  } else {
    return res.status(400).json({ success: false, error: 'Check-in photo is required' });
  }

  // 4. Shift Validation (Late / Early Check)
  let status = 'Present';
  const fullEmployee = await Employee.findById(employee._id).populate('shift');
  
  if (fullEmployee && fullEmployee.shift) {
    const shift = fullEmployee.shift;
    const now = new Date();
    
    // Check if it's a working day
    if (!shift.workingDays.includes(now.getDay())) {
      // It's a non-working day, but we allow them to check in anyway (e.g. Overtime)
      status = 'Present'; // Or something like 'Overtime'
    } else {
      // Parse shift start time "HH:mm"
      const [startHour, startMin] = shift.startTime.split(':').map(Number);
      const shiftStartTime = new Date(now);
      shiftStartTime.setHours(startHour, startMin, 0, 0);
      
      const gracePeriodMs = (shift.gracePeriodMinutes || 15) * 60 * 1000;
      
      // Calculate diff in milliseconds
      const diffMs = now.getTime() - shiftStartTime.getTime();
      
      if (diffMs > gracePeriodMs) {
        status = 'Late';
      } else if (diffMs < -gracePeriodMs) {
        status = 'Early';
      }
    }
  }

  // 5. Create Attendance Record
  const attendance = await Attendance.create({
    employeeId: employee._id,
    date: new Date(),
    checkInTime: new Date(),
    status,
    workMode,
    location: {
      latitude: latitude || null,
      longitude: longitude || null,
      address: address || null,
      verified
    },
    photoUrl
  });

  // Emit socket event for real-time notification to admin
  if (req.io) {
    req.io.emit('attendanceTaken', {
      employeeName: `${fullEmployee?.firstName || employee.firstName} ${fullEmployee?.lastName || employee.lastName}`,
      time: new Date(),
      status: 'Check-In',
      date: new Date(),
      location: address || (latitude ? `${latitude}, ${longitude}` : 'Not Available'),
      shiftName: fullEmployee?.shift?.name || 'No Shift'
    });
  }

  res.status(201).json({
    success: true,
    data: attendance
  });
});

// @desc    Check-Out
// @route   POST /api/attendance/check-out
// @access  Private (Employee)
export const checkOut = asyncHandler(async (req, res, next) => {
  const employee = req.employee;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const attendance = await Attendance.findOne({
    employeeId: employee._id,
    date: { $gte: startOfDay, $lte: endOfDay }
  });

  if (!attendance) {
    return res.status(404).json({ success: false, error: 'No check-in record found for today' });
  }

  if (attendance.checkOutTime) {
    return res.status(400).json({ success: false, error: 'Already checked out for today' });
  }

  const checkOutTime = new Date();
  const totalWorkingHours = (checkOutTime - attendance.checkInTime) / (1000 * 60 * 60); // diff in hours

  attendance.checkOutTime = checkOutTime;
  attendance.totalWorkingHours = Number(totalWorkingHours.toFixed(2));
  
  await attendance.save();

  // Emit socket event for real-time notification to admin
  if (req.io) {
    const fullEmployee = await Employee.findById(employee._id).populate('shift');
    req.io.emit('attendanceTaken', {
      employeeName: `${fullEmployee?.firstName || employee.firstName} ${fullEmployee?.lastName || employee.lastName}`,
      time: new Date(),
      status: 'Check-Out',
      checkInTime: attendance.checkInTime,
      checkOutTime,
      date: new Date(),
      location: attendance.location?.address || (attendance.location?.latitude ? `${attendance.location.latitude}, ${attendance.location.longitude}` : 'Not Available'),
      shiftName: fullEmployee?.shift?.name || 'No Shift'
    });
  }

  res.status(200).json({
    success: true,
    data: attendance
  });
});

// @desc    Get Attendance History
// @route   GET /api/attendance/history
// @access  Private (Employee / Admin)
export const getHistory = asyncHandler(async (req, res, next) => {
  const { month, year, employeeId } = req.query;
  const query = {};

  // If Admin wants specific employee, or employee gets their own
  if (req.employee.role === 'admin') {
    if (employeeId) {
      query.employeeId = employeeId;
    }
    // If no employeeId provided, admin sees all (do not set query.employeeId)
  } else {
    query.employeeId = req.employee._id;
  }

  if (month && year) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    query.date = { $gte: startDate, $lte: endDate };
  }

  const history = await Attendance.find(query)
    .sort({ date: -1 })
    .populate({
      path: 'employeeId',
      select: 'firstName lastName empId shift',
      populate: {
        path: 'shift',
        select: 'name startTime endTime'
      }
    });

  res.status(200).json({
    success: true,
    count: history.length,
    data: history
  });
});
