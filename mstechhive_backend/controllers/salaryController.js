import Employee from '../models/Employee.js';

export const getMySalary = async (req, res) => {
  try {
    const employeeId = req.employee._id;
    const employee = await Employee.findById(employeeId).select('salaryStructure incrementHistory');
    
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    res.json({
      success: true,
      salaryStructure: employee.salaryStructure,
      incrementHistory: employee.incrementHistory
    });
  } catch (error) {
    console.error('Get My Salary Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const updateEmployeeSalary = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { baseSalary, allowances, deductions, reason } = req.body;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const previousSalary = employee.salaryStructure?.baseSalary || 0;

    // Optional: Only add to history if baseSalary actually changed
    if (baseSalary !== undefined && baseSalary !== previousSalary) {
      employee.incrementHistory.push({
        date: new Date(),
        previousSalary,
        newSalary: baseSalary,
        reason: reason || 'Salary Adjustment'
      });
    }

    employee.salaryStructure = {
      baseSalary: baseSalary !== undefined ? baseSalary : employee.salaryStructure?.baseSalary,
      allowances: allowances !== undefined ? allowances : employee.salaryStructure?.allowances,
      deductions: deductions !== undefined ? deductions : employee.salaryStructure?.deductions,
    };

    await employee.save();

    res.json({
      success: true,
      message: 'Salary structure updated successfully',
      salaryStructure: employee.salaryStructure,
      incrementHistory: employee.incrementHistory
    });
  } catch (error) {
    console.error('Update Employee Salary Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getAllEmployeesSalary = async (req, res) => {
  try {
    const employees = await Employee.find().select('firstName lastName email department position salaryStructure');
    res.json({
      success: true,
      employees
    });
  } catch (error) {
    console.error('Get All Employees Salary Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
