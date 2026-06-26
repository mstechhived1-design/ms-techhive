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
    const { salaryPerAnnum, deductPF, deductESI, reason, monthlyBonus } = req.body;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const previousSalary = employee.salaryStructure?.baseSalary || 0;

    let calculatedBaseSalary = employee.salaryStructure?.baseSalary || 0;
    let calculatedAllowances = employee.salaryStructure?.allowances || 0;
    let calculatedDeductions = employee.salaryStructure?.deductions || 0;

    if (salaryPerAnnum !== undefined) {
      const clean = String(salaryPerAnnum).toLowerCase().replace(/[^0-9.]/g, '');
      const num = parseFloat(clean);
      if (!isNaN(num) && num > 0) {
        const annualSalary = num < 100 ? num * 100000 : num;
        const monthlySalary = annualSalary / 12;
        calculatedBaseSalary = Math.round(monthlySalary * 0.50);
        calculatedAllowances = Math.round(monthlySalary * 0.50);
        calculatedDeductions = 0;
      } else {
        calculatedBaseSalary = 0;
        calculatedAllowances = 0;
        calculatedDeductions = 0;
      }
    }

    // Optional: Only add to history if baseSalary actually changed
    if (salaryPerAnnum !== undefined && calculatedBaseSalary !== previousSalary) {
      employee.incrementHistory.push({
        date: new Date(),
        previousSalary,
        newSalary: calculatedBaseSalary,
        reason: reason || `Salary Adjustment (${salaryPerAnnum})`
      });
    }

    employee.baseSalary = calculatedBaseSalary;
    employee.salaryStructure = {
      baseSalary: calculatedBaseSalary,
      allowances: calculatedAllowances,
      deductions: calculatedDeductions,
      deductPF: deductPF !== undefined ? deductPF : employee.salaryStructure?.deductPF,
      deductESI: deductESI !== undefined ? deductESI : employee.salaryStructure?.deductESI,
      salaryPerAnnum: salaryPerAnnum !== undefined ? salaryPerAnnum : (employee.salaryStructure?.salaryPerAnnum || ""),
      monthlyBonus: monthlyBonus !== undefined ? Number(monthlyBonus) : (employee.salaryStructure?.monthlyBonus || 0),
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
    const employees = await Employee.find().select('firstName lastName email department position salaryStructure fatherName pan pfAccount bankName bankAccount branch esiAccount uan aadharNumber birthday dateOfJoining phoneNumber payMode scale empId employeeId');
    res.json({
      success: true,
      employees
    });
  } catch (error) {
    console.error('Get All Employees Salary Error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
