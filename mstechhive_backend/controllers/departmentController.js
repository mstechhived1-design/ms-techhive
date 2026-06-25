import Department from '../models/Department.js';
import Employee from '../models/Employee.js'; // Import Employee model
import logger from '../utils/logger.js';

// @desc    Get all departments
// @route   GET /api/departments
// @access  Public
export const getDepartments = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    
    if (status) {
      filter.status = status;
    }

    const departments = await Department.find(filter)
      .populate('head', 'name email')
      .sort({ name: 1 });

    // Dynamically calculate employee counts
    const departmentsWithCounts = await Promise.all(departments.map(async (dept) => {
      const count = await Employee.countDocuments({ 
        department: dept.name,
        status: { $in: ['active', 'inactive', 'former'] } // Count all employees associated with this department
      });
      
      // Update the stored count if it doesn't match (self-healing)
      if (dept.employeeCount !== count) {
        dept.employeeCount = count;
        await dept.save();
      }
      
      return dept;
    }));

    res.status(200).json({
      success: true,
      data: departmentsWithCounts
    });
  } catch (error) {
    logger.error('Error fetching departments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch departments'
    });
  }
};

// @desc    Get single department
// @route   GET /api/departments/:id
// @access  Public
export const getDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id)
      .populate('head', 'name email position');

    if (!department) {
      return res.status(404).json({
        success: false,
        error: 'Department not found'
      });
    }

    // Sync count
    const count = await Employee.countDocuments({ 
        department: department.name,
        status: { $in: ['active', 'inactive', 'former'] }
    });
    
    if (department.employeeCount !== count) {
        department.employeeCount = count;
        await department.save();
    }

    res.status(200).json({
      success: true,
      data: department
    });
  } catch (error) {
    logger.error('Error fetching department:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch department'
    });
  }
};

// @desc    Create new department
// @route   POST /api/departments
// @access  Private/Admin
export const createDepartment = async (req, res) => {
  try {
    const { name, description, head } = req.body;

    // Check if department already exists
    const existingDepartment = await Department.findOne({ name });
    if (existingDepartment) {
      return res.status(400).json({
        success: false,
        error: 'Department with this name already exists'
      });
    }

    const department = await Department.create({
      name,
      description,
      head
    });

    res.status(201).json({
      success: true,
      data: department
    });
  } catch (error) {
    logger.error('Error creating department:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create department'
    });
  }
};

// @desc    Update department
// @route   PUT /api/departments/:id
// @access  Private/Admin
export const updateDepartment = async (req, res) => {
  try {
    const { name, description, head, status } = req.body;

    let department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        error: 'Department not found'
      });
    }

    // Check if new name already exists (if name is being changed)
    if (name && name !== department.name) {
      const existingDepartment = await Department.findOne({ name });
      if (existingDepartment) {
        return res.status(400).json({
          success: false,
          error: 'Department with this name already exists'
        });
      }
    }

    department = await Department.findByIdAndUpdate(
      req.params.id,
      { name, description, head, status },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      data: department
    });
  } catch (error) {
    logger.error('Error updating department:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update department'
    });
  }
};

// @desc    Delete department
// @route   DELETE /api/departments/:id
// @access  Private/Admin
export const deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        error: 'Department not found'
      });
    }

    // Check if department has employees (Real-time check)
    const employeeCount = await Employee.countDocuments({ department: department.name });

    if (employeeCount > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete department with active employees'
      });
    }

    await department.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    logger.error('Error deleting department:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete department'
    });
  }
};
