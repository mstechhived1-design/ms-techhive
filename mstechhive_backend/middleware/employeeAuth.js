import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Employee from '../models/Employee.js';

// Protect routes for employees
export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Not authorized to access this route',
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Support Main Admin from MSTechHive
    if (!decoded.type || decoded.type !== 'employee') {
      const User = (await import('../models/User.js')).default;
      
      let user;
      try {
        user = await User.findById(decoded.id);
      } catch (dbErr) {
        return res.status(503).json({
          success: false,
          error: 'Database connection failed. Please try again.',
        });
      }
      
      if (user && user.role === 'admin') {
        let emp;
        try {
          emp = await Employee.findOne({ email: user.email });
          if (!emp) {
            const empId = await Employee.getNextEmpId();
            const nameParts = user.name.split(' ');
            emp = await Employee.create({
              empId,
              firstName: nameParts[0],
              lastName: nameParts[1] || 'Admin',
              email: user.email,
              password: crypto.randomBytes(32).toString('hex'),
              position: 'System Administrator',
              role: 'admin',
              createdBy: user._id
            });
          }
        } catch (dbErr) {
          return res.status(503).json({
            success: false,
            error: 'Database connection failed. Please try again.',
          });
        }
        
        req.employee = emp;
        return next();
      }

      return res.status(401).json({
        success: false,
        error: 'Invalid token type',
      });
    }

    let employee;
    try {
      employee = await Employee.findById(decoded.id);
    } catch (dbErr) {
      return res.status(503).json({
        success: false,
        error: 'Database connection failed. Please try again.',
      });
    }

    if (!employee) {
      return res.status(401).json({
        success: false,
        error: 'Employee not found',
      });
    }

    req.employee = employee;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: 'Not authorized to access this route',
    });
  }
};

// Grant access to specific roles within Employee model
export const authorizeEmployeeRole = (...roles) => {
  return (req, res, next) => {
    if (!req.employee) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized',
      });
    }
    
    const empRole = req.employee.role || 'employee';
    if (!roles.includes(empRole)) {
      return res.status(403).json({
        success: false,
        error: `Role ${empRole} is not authorized to access this route`,
      });
    }
    next();
  };
};

