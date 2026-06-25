'use client';

import React from 'react';
import { EmployeeProfileView } from '@/components/employee/EmployeeProfileView';

export default function TeamClientView({ empId }: { empId: string }) {
  return <EmployeeProfileView empId={empId} />;
}
