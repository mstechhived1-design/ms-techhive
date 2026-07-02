'use client';

import React, { useState, useEffect } from 'react';
import { Printer, X, Download, Calculator, Loader2 } from 'lucide-react';

const numberToWords = (num: number) => {
  if (num === 0) return 'Zero';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const convert = (n: number): string => {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + convert(n % 100) : '');
    return '';
  };

  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const remaining = Math.floor(num % 1000);

  let str = '';
  if (crore > 0) str += convert(crore) + ' Crore ';
  if (lakh > 0) str += convert(lakh) + ' Lakh ';
  if (thousand > 0) str += convert(thousand) + ' Thousand ';
  if (remaining > 0) str += convert(remaining);
  return str.trim() + ' Only';
};

export default function PayslipView({ 
  employee, 
  onClose, 
  employees,
  token,
  backendUrl,
  isEmployee = false
}: { 
  employee?: any, 
  onClose?: () => void, 
  employees?: any[],
  token: string,
  backendUrl: string,
  isEmployee?: boolean
}) {
  const [selectedId, setSelectedId] = useState(employee?._id || '');
  
  // Date Range States
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10);
  });

  const [totalWorkingDays, setTotalWorkingDays] = useState(30);
  const [presentDays, setPresentDays] = useState(30);
  const [lopDays, setLopDays] = useState(0);
  const [paidLeaves, setPaidLeaves] = useState(0);
  const [leaveBalance, setLeaveBalance] = useState(0);
  const [weekOffs, setWeekOffs] = useState(0);
  const [basicSalary, setBasicSalary] = useState(20000);
  const [monthlyBonus, setMonthlyBonus] = useState(0);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [holidayCount, setHolidayCount] = useState(0);
  
  const [companySettings, setCompanySettings] = useState({
    companyName: 'MS TECH HIVE',
    companyAddress: '',
    companyLandmark: '',
    companyCity: '',
    companyPhone: '',
    companyEmail: '',
    companyLogo: '',
    companyStamp: ''
  });

  const selectedEmployee = employees?.find(e => e._id === selectedId) || employee;

  // Helper: ensure Indian phone numbers are prefixed with +91
  const formatIndianPhone = (phone: string) => {
    if (!phone) return '';
    const cleaned = phone.replace(/\s+/g, '').replace(/-/g, '');
    if (cleaned.startsWith('+')) return cleaned;          // already has country code
    if (cleaned.startsWith('91') && cleaned.length === 12) return `+${cleaned}`; // 919032...
    if (cleaned.length === 10) return `+91 ${cleaned}`;   // bare 10-digit
    return phone; // return as-is for anything else
  };

  useEffect(() => {
    async function loadCompanyDetails() {
      try {
        const res = await fetch(`${backendUrl}/api/settings/company-details`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) {
          console.warn(`[PayslipView] company-details fetch failed: HTTP ${res.status}`);
          return;
        }
        const data = await res.json();
        if (data.success && data.data) {
          const d = data.data;

          if (d.salaryCycleStartDate && d.salaryCycleEndDate) {
            setFromDate(d.salaryCycleStartDate);
            setToDate(d.salaryCycleEndDate);
          }

          // Build full address from all parts
          const addrParts = [d.doorNumber, d.landmark, d.street, d.city, d.state, d.pincode].filter(Boolean);
          const addr = addrParts.join(', ');
          setCompanySettings({
            companyName: 'MS TECH HIVE',
            companyAddress: addr,
            companyLandmark: d.landmark || '',
            companyCity: d.city || '',
            companyPhone: formatIndianPhone(d.companyPhone || ''),
            companyEmail: d.companyEmail || '',
            companyLogo: d.companyLogo || '',
            companyStamp: d.companyStamp || ''
          });
        }
      } catch (err) {
        console.error('[PayslipView] Failed to load company details', err);
      }
    }
    loadCompanyDetails();
  }, [backendUrl, token]);

  useEffect(() => {
    if (selectedId) {
      calculatePayroll();
    }
  }, [selectedId, fromDate, toDate]);

  async function calculatePayroll() {
    if (!selectedId) return;
    setCalculating(true);
    try {
      const start = new Date(fromDate);
      const end = new Date(toDate);
      
      // 1. Calculate Period Days
      const timeDiff = end.getTime() - start.getTime();
      const periodDays = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;

      // 2. Calculate Week Offs (Sundays + Second Saturdays)
      let weekOffCount = 0;
      const monthSaturdayCount: Record<string, number> = {}; 
      
      const tempDate = new Date(start);
      while (tempDate <= end) {
        const day = tempDate.getDay();
        const monthKey = `${tempDate.getFullYear()}-${tempDate.getMonth()}`;
        
        if (day === 0) { // Sunday
          weekOffCount++;
        } else if (day === 6) { // Saturday
          if (!monthSaturdayCount[monthKey]) monthSaturdayCount[monthKey] = 0;
          monthSaturdayCount[monthKey]++;
          if (monthSaturdayCount[monthKey] === 2) { // Second Saturday
            weekOffCount++;
          }
        }
        tempDate.setDate(tempDate.getDate() + 1);
      }
      setWeekOffs(weekOffCount);

      // 3. Define Working Days (Total Period Days - Week Offs)
      const calculatedWorkingDays = periodDays - weekOffCount;
      setTotalWorkingDays(calculatedWorkingDays);

      // 4. Fetch Attendance for Employee
      const attRes = await fetch(`${backendUrl}/api/attendance/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const attData = await attRes.json();
      
      let logs = attData?.history || [];
      logs = logs.filter((log: any) => log.employeeId === selectedId || (log.employeeId && log.employeeId._id === selectedId));
      
      logs = logs.filter((log: any) => {
         const logDate = new Date(log.date);
         return logDate >= start && logDate <= end;
      });

      const presentCount = logs.length > 0 ? logs.length : calculatedWorkingDays;
      setPresentDays(presentCount);

      // 5. Fetch and Calculate Leaves
      const leavesRes = await fetch(`${backendUrl}/api/leaves`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const leavesData = await leavesRes.json();
      
      const allEmpLeaves = (leavesData?.leaves || []).filter((l: any) => 
        (l.employeeId?._id === selectedId || l.employeeId === selectedId) && 
        (l.status === 'Approved' || l.status === 'approved')
      );

      const empLeavesForPeriod = allEmpLeaves.filter((l: any) => {
        const leaveStart = new Date(l.startDate);
        const leaveEnd = new Date(l.endDate);
        return leaveStart <= end && leaveEnd >= start;
      });

      let currentPeriodLeaves = 0;
      empLeavesForPeriod.forEach((leave: any) => {
        const lStart = new Date(Math.max(new Date(leave.startDate).getTime(), start.getTime()));
        const lEnd = new Date(Math.min(new Date(leave.endDate).getTime(), end.getTime()));
        const diff = Math.ceil((lEnd.getTime() - lStart.getTime()) / (1000 * 3600 * 24)) + 1;
        currentPeriodLeaves += diff;
      });
      setPaidLeaves(currentPeriodLeaves);

      const doj = selectedEmployee?.dateOfJoining ? new Date(selectedEmployee.dateOfJoining) : null;
      let totalAccrued = 0;
      let totalUsed = 0;

      if (doj) {
        const monthsDiff = (end.getFullYear() - doj.getFullYear()) * 12 + (end.getMonth() - doj.getMonth()) + 1;
        const monthlyRate = selectedEmployee?.paidLeaves || 1; 
        totalAccrued = Math.max(0, monthsDiff * monthlyRate);

        allEmpLeaves.forEach((l: any) => {
          const lStart = new Date(l.startDate);
          if (lStart <= end) {
            const startLimit = new Date(Math.max(lStart.getTime(), doj.getTime()));
            const endLimit = new Date(Math.min(new Date(l.endDate).getTime(), end.getTime()));
            if (startLimit <= endLimit) {
              const diff = Math.ceil((endLimit.getTime() - startLimit.getTime()) / (1000 * 3600 * 24)) + 1;
              totalUsed += diff;
            }
          }
        });
        const currentBalance = totalAccrued - totalUsed;
        setLeaveBalance(currentBalance);
      }
      
      const salaryRes = await fetch(`${backendUrl}/api/salary/all`, {
          headers: { Authorization: `Bearer ${token}` }
      });
      const salData = await salaryRes.json();
      const thisEmpSalary = (salData?.employees || []).find((e: any) => e._id === selectedId);
      
      if (thisEmpSalary?.salaryStructure) {
        const totalBase = (thisEmpSalary.salaryStructure.baseSalary || 0) + (thisEmpSalary.salaryStructure.allowances || 0);
        setBasicSalary(totalBase);
        setMonthlyBonus(thisEmpSalary.salaryStructure.monthlyBonus || 0);
      }

      // Fetch Holidays
      const holidayRes = await fetch(`${backendUrl}/api/holidays`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const holidayData = await holidayRes.json();
      if (holidayData.success) {
        const hCount = holidayData.data.filter((h: any) => {
          const hDate = new Date(h.date);
          return hDate >= start && hDate <= end;
        }).length;
        setHolidayCount(hCount);
      }

    } catch (err) {
      console.error('Calculation failed:', err);
    } finally {
      setCalculating(false);
    }
  }

  const calculations = React.useMemo(() => {
    const absentDays = Math.max(0, totalWorkingDays - presentDays);
    const monthlyEntitlement = selectedEmployee?.paidLeaves || 1;
    const effectivePaidLeaves = Math.min(paidLeaves, monthlyEntitlement);
    
    const paidHolidays = holidayCount;
    const earnedDays = presentDays + effectivePaidLeaves + paidHolidays;
    
    // Scale Monthly CTC by working/earned days to get Earned CTC
    const perDayCTC = totalWorkingDays > 0 ? basicSalary / totalWorkingDays : 0;
    const earnedCTC = Math.round(perDayCTC * earnedDays);

    const pfActive = selectedEmployee?.salaryStructure?.deductPF ?? false;
    const esiActive = selectedEmployee?.salaryStructure?.deductESI ?? false;

    let grossEarnings = 0;
    let employerPF = 0;
    let employerESI = 0;
    
    // If Gross Salary <= 21000, ESI is applicable at 3.25% (Employer) and 0.75% (Employee)
    // CTC = Gross + (pfActive ? Employer PF (12% of Basic, which is 50% of Gross = 6% of Gross) : 0) + (esiActive ? Employer ESI (3.25% of Gross) : 0)
    const pfMultiplier = pfActive ? 0.06 : 0;
    const esiMultiplier = esiActive ? 0.0325 : 0;
    
    const divisorWithEsi = 1 + pfMultiplier + esiMultiplier;
    const divisorWithoutEsi = 1 + pfMultiplier;
    
    const estimatedGrossWithEsi = earnedCTC / divisorWithEsi;
    
    if (esiActive && estimatedGrossWithEsi <= 21000) {
      grossEarnings = Math.round(earnedCTC / divisorWithEsi);
      employerESI = Math.round(grossEarnings * 0.0325);
    } else {
      grossEarnings = Math.round(earnedCTC / divisorWithoutEsi);
      employerESI = 0;
    }
    
    const basic = Math.round(grossEarnings * 0.55); // Keep basic salary portion (usually 50-55% in India, matching existing files)
    // Wait, let's keep the existing basic proportion: Math.round(grossEarnings * 0.50)
    const basicCorrected = Math.round(grossEarnings * 0.50);
    employerPF = pfActive ? Math.round(basicCorrected * 0.12) : 0;
    
    // Employee Deductions
    const employeePF = pfActive ? Math.round(basicCorrected * 0.12) : 0;
    const employeeESI = (esiActive && employerESI > 0) ? Math.round(grossEarnings * 0.0075) : 0;
    const totalDeductions = employeePF + employeeESI;
    
    // Allowances
    const hra = Math.round(basicCorrected * 0.40);
    const transport = Math.min(1600, Math.round(grossEarnings * 0.05));
    const medical = Math.min(1250, Math.round(grossEarnings * 0.05));
    const special = Math.max(0, grossEarnings - (basicCorrected + hra + transport + medical));
    
    const netPay = Math.round(grossEarnings - totalDeductions) + monthlyBonus;
    const totalCtc = grossEarnings + employerPF + employerESI + monthlyBonus;

    return {
      basic: basicCorrected,
      hra,
      transport,
      medical,
      special,
      grossEarnings,
      monthlyBonus,
      employeePF,
      employeeESI,
      totalDeductions,
      netPay,
      employerPF,
      employerESI,
      totalCtc,
      absentDays
    };
  }, [basicSalary, monthlyBonus, totalWorkingDays, presentDays, paidLeaves, weekOffs, selectedEmployee, holidayCount]);

  const getMonthYearShort = () => {
    const d = new Date(fromDate);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N.A.';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const handlePrint = () => {
    if (!selectedEmployee) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const companyLogo = companySettings.companyLogo;
    const absoluteLogoUrl = companyLogo
      ? (companyLogo.startsWith('http') ? companyLogo : window.location.origin + companyLogo)
      : '';
    
    const logoHtml = absoluteLogoUrl 
      ? `<div style="text-align: center; margin-bottom: 4px;">
           <img src="${absoluteLogoUrl}" style="max-height: 45px; max-width: 140px; object-fit: contain;" alt="Logo" />
         </div>`
      : '';

    const stampUrl = companySettings.companyStamp;
    const absoluteStampUrl = stampUrl
      ? (stampUrl.startsWith('http') ? stampUrl : window.location.origin + stampUrl)
      : '';

    const signatoryHtml = absoluteStampUrl
      ? `<div style="display: flex; flex-direction: column; align-items: center; width: 170px; margin-top: -15px;">
           <img src="${absoluteStampUrl}" style="max-height: 85px; max-width: 170px; object-fit: contain; margin-bottom: 2px; opacity: 0.9;" alt="Stamp" />
           <div class="sig-box" style="border-top: 1px solid #000; width: 100%; padding-top: 3px; font-weight: 800; font-size: 10px; text-align: center;">Authorised Signatory</div>
         </div>`
      : `<div style="display: flex; flex-direction: column; align-items: center; width: 170px; margin-top: 20px;">
           <div class="sig-box" style="border-top: 1px solid #000; width: 100%; padding-top: 3px; font-weight: 800; font-size: 10px; text-align: center;">Authorised Signatory</div>
         </div>`;

    const htmlContent = `
      <html>
        <head>
          <title>Payslip - ${selectedEmployee?.firstName || selectedEmployee?.name}</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
          <style>
            @page { 
              size: A4; 
              margin: 5mm; 
            }
            * { box-sizing: border-box; }
            body { 
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; 
              color: #000;
              background: #fff; 
              line-height: 1.1; 
              font-size: 10px;
              margin: 0;
              padding: 0;
            }
            .container { 
              width: 100%; 
              margin: 0 auto; 
              border: 1px solid #000; 
              padding: 10px 12px;
            }
            .header-info { text-align: center; margin-bottom: 6px; }
            .company-name { 
              font-size: 16px; 
              font-weight: 800; 
              text-transform: uppercase;
              letter-spacing: 0.02em;
              margin: 2px 0;
            }
            .company-address { font-size: 9px; margin: 0; font-weight: bold; }
            .contact-info { font-size: 9px; margin: 0; }
            
            .title-section { 
              text-align: center; 
              border-top: 1px solid #000; 
              border-bottom: 1px solid #000; 
              padding: 4px 0; 
              margin-bottom: 8px; 
            }
            .pay-title { font-size: 12px; font-weight: 800; text-transform: uppercase; }
            .pay-period { font-size: 9px; font-weight: bold; margin-top: 2px; }
            
            table { width: 100%; border-collapse: collapse; margin-bottom: 0; }
            th, td { border: 1px solid #000; padding: 3px 6px; font-size: 10px; }
            th { background-color: #f2f2f2; text-align: left; font-weight: 800; color: #000; }
            
            .label-cell { width: 130px; font-weight: 600; font-size: 8.5px; text-transform: uppercase; }
            .value-cell { font-weight: 800; font-size: 9.5px; }
            .colon-cell { width: 8px; border-left: none; border-right: none; text-align: center; }
            
            .amount-col { text-align: right; width: 100px; font-weight: 800; }
            .total-row { font-weight: 800; background: #f2f2f2; color: #000; }
            
            .net-pay-box { 
              border: 1px solid #000; 
              background: #fff;
              padding: 6px 10px; 
              font-size: 10px; 
              margin-top: -1px;
            }
            .ctc-header { background: #f2f2f2; font-weight: 800; text-align: left; border: 1px solid #000; padding: 3px 6px; margin-top: 8px; }
            
            .footer-note { font-size: 8.5px; margin-top: 4px; font-style: normal; font-weight: bold; }
            .signature-area { display: flex; justify-content: flex-end; margin-top: 15px; }
            .sig-box { 
              width: 170px; 
              text-align: center; 
              border-top: 1px solid #000; 
              padding-top: 3px; 
              font-weight: 800; 
              font-size: 10px;
            }
 
            @media print {
              body { padding: 0; background: none; -webkit-print-color-adjust: exact; }
              .container { border: 1.2px solid #000; box-shadow: none; max-width: none; }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header-info">
                ${logoHtml}
                <div class="company-name">${companySettings.companyName || 'Company Name'}</div>
                <div class="company-address">${companySettings.companyAddress || ''}</div>
                ${companySettings.companyCity && !companySettings.companyAddress.includes(companySettings.companyCity) ? `<div class="company-address">${companySettings.companyCity}</div>` : ''}
                <div class="contact-info">${companySettings.companyPhone ? `Phone : <b>${companySettings.companyPhone}</b>` : ''} ${companySettings.companyEmail ? `&nbsp; email : <b>${companySettings.companyEmail}</b>` : ''}</div>
            </div>
 
            <div class="title-section">
                <div class="pay-title">Pay Slip For the Period</div>
                <div class="pay-period">(From ${formatDate(fromDate)} To ${formatDate(toDate)})</div>
            </div>
 
            <table>
                <tbody>
                    <tr>
                        <td style="width: 50%; padding: 0; vertical-align: top; border-right: none;">
                            <table style="border: none;">
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Employee Name</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(`${selectedEmployee?.firstName || selectedEmployee?.name || ''} ${selectedEmployee?.lastName || ''}`).trim().toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Father's Name</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.fatherName || 'N.A.').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">PAN</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.pan || 'N.A.').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">PF A/c No</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.pfAccount || 'N.A.').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Branch</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.branch || 'HQ').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Designation</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.position || selectedEmployee?.designation || '').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Scale</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.scale || 'N.A.').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Pay Mode</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.payMode || 'TRANSFER').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Mobile</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${selectedEmployee?.phone || selectedEmployee?.phoneNumber || ''}</td></tr>
                            </table>
                        </td>
                        <td style="width: 50%; padding: 0; vertical-align: top;">
                            <table style="border: none;">
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Employee Code</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.empId || selectedEmployee?.employeeId || '').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">DOJ</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${formatDate(selectedEmployee?.dateOfJoining) || 'N.A.'}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Bank A/c No.</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${selectedEmployee?.bankAccount || 'N.A.'}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">ESI A/c No</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.esiAccount || 'N.A.').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Department</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.department || '').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Bank Name</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.bankName || 'N.A.').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">DOB</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${formatDate(selectedEmployee?.birthday) || 'N.A.'}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">UAN</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${(selectedEmployee?.uan || 'N.A.').toUpperCase()}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Aadhar No.</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${selectedEmployee?.aadharNumber || 'N.A.'}</td></tr>
                            </table>
                        </td>
                    </tr>
                </tbody>
            </table>
 
            <table style="border-top: none;">
                <tbody>
                    <tr>
                        <td style="width: 50%; padding: 0; vertical-align: top; border-right: none;">
                             <table style="border: none;">
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Working Days</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${totalWorkingDays}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Sundays</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${weekOffs}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Approved Leaves</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none; color: #1e40af;">${paidLeaves}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Absent Days</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none; color: #991b1b;">${calculations.absentDays}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Present Days</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${presentDays}</td></tr>
                             </table>
                        </td>
                        <td style="width: 50%; padding: 0; vertical-align: top;">
                            <table style="border: none;">
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Total Working Days</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none; color: #16a34a; font-size: 8.5px;">${totalWorkingDays}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Paid Holidays</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${selectedEmployee?.paidHolidays || 0}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Actual Payable Days</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none;">${presentDays + paidLeaves + (selectedEmployee?.paidHolidays || 0)}</td></tr>
                                <tr style="border: none;"><td class="label-cell" style="border: none;">Leave Balance</td><td class="colon-cell" style="border: none;">:</td><td class="value-cell" style="border: none; color: #1e40af;">${leaveBalance < 0 ? 0 : leaveBalance} (Carried)</td></tr>
                            </table>
                        </td>
                    </tr>
                </tbody>
            </table>
 
            <table style="border-top: none;">
                <thead>
                    <tr>
                        <th style="width: 35%;">Earnings</th>
                        <th class="amount-col">Amount Rs.</th>
                        <th style="width: 35%;">Deductions</th>
                        <th class="amount-col">Amount Rs.</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td>BASIC SALARY</td><td class="amount-col">${calculations.basic.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td><td>PF</td><td class="amount-col">${calculations.employeePF.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td></tr>
                     <tr><td>HRA</td><td class="amount-col">${calculations.hra.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td><td>ESI</td><td class="amount-col">${calculations.employeeESI.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td></tr>
                     <tr><td>TRANSPORT ALLOWANCE</td><td class="amount-col">${calculations.transport.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td><td>&nbsp;</td><td class="amount-col">&nbsp;</td></tr>
                     <tr><td>Medical Allowance</td><td class="amount-col">${calculations.medical.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td><td>&nbsp;</td><td class="amount-col">&nbsp;</td></tr>
                     <tr><td>Special Allowance</td><td class="amount-col">${calculations.special.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td><td>&nbsp;</td><td class="amount-col">&nbsp;</td></tr>
                     <tr><td>Salary Arrears</td><td class="amount-col">0.00</td><td></td><td class="amount-col"></td></tr>
                     <tr><td>Bonus</td><td class="amount-col">${calculations.monthlyBonus.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td><td></td><td class="amount-col"></td></tr>
                    <tr class="total-row">
                        <td>Total Earnings</td><td class="amount-col">${(calculations.grossEarnings + calculations.monthlyBonus).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td>Total Deductions</td><td class="amount-col">${calculations.totalDeductions.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                </tbody>
            </table>
 
            <div class="net-pay-box">
                <div style="font-weight: 900;">Net Pay : Rs. ${calculations.netPay.toLocaleString('en-IN', { minimumFractionDigits: 2 })} &nbsp;&nbsp; (In Words : ${numberToWords(calculations.netPay)})</div>
            </div>
 
            <div class="ctc-header">Employer's Contribution (CTC)</div>
            <table>
                <tbody>
                    <tr><td>GROSS EARNING</td><td class="amount-col">${calculations.grossEarnings.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td></tr>
                    <tr><td style="display:flex;justify-content:space-between;border:none;"><span>EMPLOYER'S PROVIDENT FUND</span> <b>${calculations.employerPF > 0 ? calculations.employerPF.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : 'Nil'}</b></td><td class="amount-col">${calculations.employerPF > 0 ? calculations.employerPF.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : 'Nil'}</td></tr>
                    <tr><td>EMPLOYER'S STATE INSURANCE</td><td class="amount-col">${calculations.employerESI > 0 ? calculations.employerESI.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : 'Nil'}</td></tr>
                    <tr class="total-row"><td style="text-align: right;">Total CTC :</td><td class="amount-col">${calculations.totalCtc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td></tr>
                </tbody>
            </table>
 
            <div class="net-pay-box" style="border-top: none;">
                 <div style="font-weight: 800;">In Words : Rs. ${numberToWords(calculations.totalCtc)}</div>
                 <div class="footer-note">TDS Deducted Upto ${getMonthYearShort()} : Rs. Nil. &nbsp; | &nbsp; This is Computer Generated Sheet, does not require Signature.</div>
                 <div class="signature-area">${signatoryHtml}</div>
            </div>
          </div>
        </body>
      </html>
    `;
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  const isModal = !!onClose;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-10 h-10 animate-spin text-yellow-400" />
      </div>
    );
  }

  return (
    <div className={`${isModal ? 'fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex justify-center items-start md:items-center p-4 overflow-y-auto' : ''}`}>
      <div className={`${isModal ? 'bg-zinc-900 w-full max-w-7xl rounded-2xl shadow-2xl border border-zinc-800' : 'w-full'}`}>
        
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-400/10 rounded-xl">
              <Calculator className="w-7 h-7 text-yellow-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Professional Payroll System</h2>
              <p className="text-sm text-zinc-400">Generate, Print & Download Payslips</p>
            </div>
          </div>
          {isModal && onClose && (
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-white hover:bg-zinc-800 rounded-lg transition">
              <X className="w-6 h-6" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 p-4 sm:p-6">
          
          {/* Left Panel - Controls */}
          <div className="lg:col-span-1 space-y-6">
            {!employee && employees && (
              <div className="bg-zinc-800/50 rounded-xl p-4 sm:p-6 border border-zinc-700">
                <h3 className="text-sm font-bold text-zinc-400 uppercase mb-4">Employee Selection</h3>
                <select 
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-yellow-400/50 outline-none"
                >
                  <option value="">Select Employee...</option>
                  {employees.map(emp => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.empId || emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="bg-zinc-800/50 rounded-xl p-4 sm:p-6 border border-zinc-700 space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-zinc-400 uppercase">Payroll Period</h3>
                {calculating && <Loader2 className="w-4 h-4 animate-spin text-yellow-400" />}
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-zinc-500 mb-1 block">From Date</label>
                  <input 
                    type="date" 
                    value={fromDate}
                    disabled={isEmployee}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white focus:ring-2 focus:ring-yellow-400/50 outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-500 mb-1 block">To Date</label>
                  <input 
                    type="date" 
                    value={toDate}
                    disabled={isEmployee}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white focus:ring-2 focus:ring-yellow-400/50 outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-900/50 p-3 rounded-lg border border-zinc-800">
                  <div className="text-[10px] text-zinc-500 uppercase">Period Days</div>
                  <div className="text-lg font-bold text-white">
                    {(() => {
                      const d1 = new Date(fromDate);
                      const d2 = new Date(toDate);
                      return Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 3600 * 24)) + 1;
                    })()}
                  </div>
                </div>
                <div className="bg-green-400/5 p-3 rounded-lg border border-green-400/20">
                  <div className="text-[10px] text-green-400 uppercase">Total Working Days</div>
                  <input 
                    type="number" 
                    value={totalWorkingDays}
                    onChange={(e) => setTotalWorkingDays(Number(e.target.value))}
                    className="w-full bg-transparent border-none text-lg font-bold text-green-400 outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-zinc-500 mb-1 block">Present Days</label>
                  <input 
                    type="number" 
                    value={presentDays}
                    onChange={(e) => setPresentDays(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-yellow-400/50 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-500 mb-1 block">Paid Leaves</label>
                  <input 
                    type="number" 
                    value={paidLeaves}
                    onChange={(e) => setPaidLeaves(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-yellow-400/50 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-zinc-500 mb-1 block">Absent Days</label>
                  <div className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2 text-white/50 cursor-not-allowed">
                    {calculations.absentDays}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-zinc-500 mb-1 block">Week Offs</label>
                  <input 
                    type="number" 
                    value={weekOffs}
                    onChange={(e) => setWeekOffs(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-yellow-400/50 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Basic Salary (Monthly)</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={basicSalary}
                    onChange={(e) => setBasicSalary(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-8 pr-4 py-3 text-white text-lg font-bold focus:ring-2 focus:ring-yellow-400/50 outline-none transition-all"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 font-bold">₹</span>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-yellow-400/10 to-yellow-600/10 rounded-xl p-4 sm:p-6 border border-yellow-400/20">
              <div className="text-xs text-yellow-400/70 uppercase mb-2">Net Payable</div>
              <div className="text-3xl font-black text-yellow-400">₹{calculations.netPay.toLocaleString('en-IN')}</div>
              <div className="text-xs text-zinc-400 mt-2">{numberToWords(calculations.netPay)}</div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={handlePrint}
                disabled={!selectedId}
                className="bg-yellow-400 text-black font-bold py-3 rounded-lg hover:bg-yellow-500 transition disabled:opacity-30 flex items-center justify-center gap-2"
              >
                <Printer className="w-5 h-5" /> Print
              </button>
              <button 
                onClick={handlePrint}
                disabled={!selectedId}
                className="bg-zinc-700 text-white font-bold py-3 rounded-lg hover:bg-zinc-600 transition disabled:opacity-30 flex items-center justify-center gap-2"
              >
                <Download className="w-5 h-5" /> Download
              </button>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-zinc-800/30 rounded-[2rem] border border-zinc-800 p-4 sm:p-6 h-[520px] overflow-y-auto custom-scrollbar-light select-none">
              {selectedEmployee ? (
                <div className="max-w-[800px] mx-auto bg-white rounded-xl shadow-2xl p-4 sm:p-8 text-black font-sans overflow-hidden">
                  <div className="text-center mb-2">
                    {companySettings.companyLogo ? (
                      <div className="flex justify-center mb-1">
                        <img 
                          src={companySettings.companyLogo} 
                          alt="Company Logo" 
                          className="max-h-[40px] max-w-[140px] object-contain"
                        />
                      </div>
                    ) : null}
                    <div className="text-sm font-black uppercase tracking-tight text-gray-900 leading-tight">{companySettings.companyName || 'Company Name'}</div>
                    <div className="text-[7.5px] text-gray-800 font-bold mt-0.5 leading-tight">{companySettings.companyAddress}</div>
                    {companySettings.companyCity && <div className="text-[7.5px] text-gray-800 font-bold">{companySettings.companyCity}</div>}
                    <div className="text-[7px] mt-0.5 text-gray-600 font-bold uppercase tracking-wider">
                      {companySettings.companyPhone && <span className="mx-2">PH: {companySettings.companyPhone}</span>}
                      {companySettings.companyEmail && <span className="mx-2">EMAIL: {companySettings.companyEmail}</span>}
                    </div>
                  </div>

                  <div className="text-center border-y border-gray-950 py-1 mb-2 bg-gray-50/50">
                    <div className="font-black text-[10px] text-gray-900 uppercase">Pay Slip For the Period</div>
                    <div className="text-[7.5px] font-bold text-gray-700">
                      (From {formatDate(fromDate)} To {formatDate(toDate)})
                    </div>
                  </div>

                  <table className="w-full border-collapse border border-gray-950 mb-2 text-[7.5px] leading-tight">
                    <tbody>
                      <tr className="border-b border-gray-950">
                        <td className="w-1/2 p-1 border-r border-gray-950 align-top">
                          <table className="w-full">
                            <tbody>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px] w-1/3">Employee Name</td><td className="w-4 text-center">:</td><td className="font-black text-gray-950">{(`${selectedEmployee?.firstName || selectedEmployee?.name || ''} ${selectedEmployee?.lastName || ''}`).trim().toUpperCase()}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Father's Name</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.fatherName || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">PAN</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.pan || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">PF A/c No</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.pfAccount || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Branch</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.branch || 'HQ'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Designation</td><td className="text-center">:</td><td className="font-black text-gray-950">{(selectedEmployee?.position || selectedEmployee?.designation || '').toUpperCase()}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Scale</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.scale || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Pay Mode</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.payMode || 'TRANSFER'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Mobile</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.phone || selectedEmployee?.phoneNumber || ''}</td></tr>
                            </tbody>
                          </table>
                        </td>
                        <td className="w-1/2 p-1 align-top">
                          <table className="w-full">
                            <tbody>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px] w-1/3">Employee Code</td><td className="w-4 text-center">:</td><td className="font-black text-gray-950">{(selectedEmployee?.empId || selectedEmployee?.employeeId || '').toUpperCase()}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">DOJ</td><td className="text-center">:</td><td className="font-black text-gray-950">{formatDate(selectedEmployee?.dateOfJoining) || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Bank A/c No.</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.bankAccount || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">ESI A/c No</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.esiAccount || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Department</td><td className="text-center">:</td><td className="font-black text-gray-950">{(selectedEmployee?.department || '').toUpperCase()}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Bank Name</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.bankName || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">DOB</td><td className="text-center">:</td><td className="font-black text-gray-950">{formatDate(selectedEmployee?.birthday) || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">UAN</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.uan || 'N.A.'}</td></tr>
                              <tr className="border-none"><td className="font-bold text-gray-600 uppercase text-[6.5px]">Aadhar No.</td><td className="text-center">:</td><td className="font-black text-gray-950">{selectedEmployee?.aadharNumber || 'N.A.'}</td></tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <table className="w-full border-collapse border border-gray-950 mb-2">
                    <tbody>
                      <tr className="border-b border-gray-950">
                        <td className="w-1/2 p-0 align-top border-r border-gray-950">
                          <table className="w-full text-[7.5px] leading-tight">
                            <tbody>
                                <tr className="border-none">
                                <td className="p-1 px-2 text-gray-600 font-bold uppercase text-[6.5px] w-1/3">Total Days</td>
                                <td className="p-1 px-2 font-black text-gray-900">{totalWorkingDays}</td>
                                </tr>
                                <tr className="border-none">
                                <td className="p-1 px-2 text-gray-600 font-bold uppercase text-[6.5px]">Sundays</td>
                                <td className="p-1 px-2 font-black text-gray-900">{weekOffs}</td>
                                </tr>
                                <tr className="border-none">
                                <td className="p-1 px-2 text-gray-600 font-bold uppercase text-[6.5px]">Approved Leaves</td>
                                <td className="p-1 px-2 font-black text-blue-600">{paidLeaves}</td>
                                </tr>
                                <tr className="border-none">
                                <td className="p-1 px-2 text-gray-600 font-bold uppercase text-[6.5px]">Paid Holidays</td>
                                <td className="p-1 px-2 font-black text-gray-900">{selectedEmployee?.paidHolidays || 0}</td>
                                </tr>
                            </tbody>
                          </table>
                        </td>
                        <td className="w-1/2 p-0 align-top">
                          <table className="w-full text-[7.5px] leading-tight">
                            <tbody>
                                <tr className="border-none">
                                <td className="p-1 px-2 text-gray-600 font-bold uppercase text-[6.5px] w-1/3">Present Days</td>
                                <td className="p-1 px-2 font-black text-gray-900">{presentDays}</td>
                                </tr>
                                <tr className="border-none">
                                <td className="p-1 px-2 text-gray-600 font-bold uppercase text-[6.5px]">Net Paid Days</td>
                                <td className="p-1 px-2 font-black text-green-600 text-[8.5px]">{presentDays + paidLeaves + weekOffs + (selectedEmployee?.paidHolidays || 0)}</td>
                                </tr>
                                <tr className="border-none">
                                <td className="p-1 px-2 text-gray-600 font-bold uppercase text-[6.5px]">Leave Balance</td>
                                <td className="p-1 px-2 font-black text-blue-600 uppercase italic text-[6px]">{leaveBalance < 0 ? 0 : leaveBalance} Carried</td>
                                </tr>
                                <tr className="border-none">
                                    <td className="p-1 px-2 text-gray-600 font-bold uppercase text-[6.5px]">Absent Days</td>
                                    <td className="p-1 px-2 font-black text-red-600">{calculations.absentDays}</td>
                                </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <table className="w-full border-collapse border border-gray-950 mb-2">
                    <thead>
                      <tr className="bg-gray-100/50">
                        <th className="border border-gray-950 p-1 text-left uppercase text-[7px] font-black">Earnings</th>
                        <th className="border border-gray-950 p-1 text-right w-20 uppercase text-[7px] font-black">Amount (₹)</th>
                        <th className="border border-gray-950 p-1 text-left uppercase text-[7px] font-black">Deductions</th>
                        <th className="border border-gray-950 p-1 text-right w-20 uppercase text-[7px] font-black">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="text-[8px] font-bold">
                      <tr>
                        <td className="border border-gray-950 p-1 uppercase">BASIC SALARY</td>
                        <td className="border border-gray-950 p-1 text-right">{calculations.basic.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="border border-gray-950 p-1">PF</td>
                        <td className="border border-gray-950 p-1 text-right">{calculations.employeePF.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                      <tr>
                        <td className="border border-gray-950 p-1 uppercase">HRA</td>
                        <td className="border border-gray-950 p-1 text-right">{calculations.hra.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="border border-gray-950 p-1">ESI</td>
                        <td className="border border-gray-950 p-1 text-right">{calculations.employeeESI.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                      <tr>
                        <td className="border border-gray-950 p-1 uppercase">TRANSPORT ALLOWANCE</td>
                        <td className="border border-gray-950 p-1 text-right">{calculations.transport.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="border border-gray-950 p-1">&nbsp;</td>
                        <td className="border border-gray-950 p-1 text-right">&nbsp;</td>
                      </tr>
                      <tr>
                        <td className="border border-gray-950 p-1 uppercase">Medical Allowance</td>
                        <td className="border border-gray-950 p-1 text-right">{calculations.medical.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="border border-gray-950 p-1">&nbsp;</td>
                        <td className="border border-gray-950 p-1 text-right">&nbsp;</td>
                      </tr>
                      <tr>
                        <td className="border border-gray-950 p-1 uppercase">Special Allowance</td>
                        <td className="border border-gray-950 p-1 text-right">{calculations.special.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="border border-gray-950 p-1">&nbsp;</td>
                        <td className="border border-gray-950 p-1 text-right">&nbsp;</td>
                      </tr>
                      {calculations.monthlyBonus > 0 && (
                        <tr>
                          <td className="border border-gray-950 p-1 uppercase text-green-700">Monthly Bonus</td>
                          <td className="border border-gray-950 p-1 text-right text-green-700">{calculations.monthlyBonus.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td className="border border-gray-950 p-1">&nbsp;</td>
                          <td className="border border-gray-950 p-1 text-right">&nbsp;</td>
                        </tr>
                      )}
                      <tr className="bg-gray-100/50 font-black">
                        <td className="border border-gray-950 p-1">Total Earnings</td>
                        <td className="border border-gray-950 p-1 text-right">{(calculations.grossEarnings + calculations.monthlyBonus).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="border border-gray-950 p-1">Total Deductions</td>
                        <td className="border border-gray-950 p-1 text-right">{calculations.totalDeductions.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="border border-gray-950 p-2 text-[8px] bg-gray-50/50 mb-2">
                    <div className="font-black">Net Pay : Rs. {calculations.netPay.toLocaleString('en-IN', { minimumFractionDigits: 2 })} &nbsp;&nbsp; <span className="font-bold">(In Words : {numberToWords(calculations.netPay)})</span></div>
                  </div>

                  {/* CTC Section */}
                  <div className="bg-gray-150/50 font-black text-[7.5px] border border-gray-950 p-1 uppercase tracking-wider mb-0.5">
                    Employer's Contribution (CTC)
                  </div>
                  <table className="w-full border-collapse border border-gray-950 mb-2 text-[7.5px]">
                    <tbody className="font-bold">
                      <tr className="border-b border-gray-950">
                        <td className="p-1">GROSS EARNING</td>
                        <td className="p-1 text-right w-20">{calculations.grossEarnings.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                      <tr className="border-b border-gray-950">
                        <td className="p-1 flex justify-between"><span>EMPLOYER'S PROVIDENT FUND</span> <b>{calculations.employerPF > 0 ? calculations.employerPF.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : 'Nil'}</b></td>
                        <td className="p-1 text-right w-20">{calculations.employerPF > 0 ? calculations.employerPF.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : 'Nil'}</td>
                      </tr>
                      <tr className="border-b border-gray-950">
                        <td className="p-1">EMPLOYER'S STATE INSURANCE</td>
                        <td className="p-1 text-right w-20">{calculations.employerESI > 0 ? calculations.employerESI.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : 'Nil'}</td>
                      </tr>
                      <tr className="bg-gray-100/50 font-black">
                        <td className="p-1 text-right">Total CTC :</td>
                        <td className="p-1 text-right w-20">{calculations.totalCtc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="border border-gray-950 p-2 text-[8px] bg-gray-50/50 mb-2">
                    <div className="font-black">In Words : Rs. {numberToWords(calculations.totalCtc)}</div>
                    <div className="text-[6.5px] text-gray-600 mt-1 font-semibold">
                      TDS Deducted Upto {getMonthYearShort()} : Rs. Nil. &nbsp; | &nbsp; This is Computer Generated Sheet, does not require Signature.
                    </div>
                    <div className="flex justify-end mt-4">
                      <div className="flex flex-col items-center w-36">
                        {companySettings.companyStamp && (
                          <img src={companySettings.companyStamp} className="max-h-[60px] max-w-[130px] object-contain mb-1 opacity-90" alt="Stamp" />
                        )}
                        <div className="border-t border-gray-950 w-full text-center pt-1 font-black text-[7px]">Authorised Signatory</div>
                      </div>
                    </div>
                  </div>

                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-zinc-500 italic">
                  Select an employee to view payslip preview
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
