'use client';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { EmployeeForm } from '@/components/dashboard/EmployeeForm';

export default function NewEmployeePage() {
  return (
    <ProtectedRoute>
      <EmployeeForm mode="create" />
    </ProtectedRoute>
  );
}

// cache bust
