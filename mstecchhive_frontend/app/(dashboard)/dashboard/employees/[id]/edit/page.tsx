'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { EmployeeForm } from '@/components/dashboard/EmployeeForm';
import { employeeService } from '@/lib/services';
import type { Employee } from '@/types/employee.types';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

function EditEmployeeContent() {
  const params = useParams();
  const employeeId = params?.id as string;
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        setLoading(true);
        const data = await employeeService.getEmployeeById(employeeId);
        if (data) {
          setEmployee(data);
        } else {
          setError('Employee not found');
        }
      } catch (err: any) {
        console.error('Error fetching employee:', err);
        setError(err.message || 'Failed to load employee');
      } finally {
        setLoading(false);
      }
    };

    if (employeeId) {
      fetchEmployee();
    }
  }, [employeeId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-8 p-8">
        <div className="space-y-4">
          <Skeleton className="h-12 w-64 rounded-xl" />
          <Skeleton className="h-6 w-96 rounded-lg" />
        </div>
        <div className="bg-card border border-border rounded-3xl p-8 space-y-8">
          <div className="flex items-center gap-6">
            <Skeleton className="w-24 h-24 rounded-full" />
            <div className="space-y-3">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <div className="text-center max-w-md w-full">
          <div className="w-20 h-20 bg-destructive/10 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-destructive/20 shadow-xl shadow-destructive/5">
            <AlertTriangle className="text-destructive w-10 h-10" />
          </div>
          <h2 className="text-3xl font-black text-foreground tracking-tighter mb-3">Dossier Unavailable</h2>
          <p className="text-muted-foreground font-medium mb-8">
            The requested employee record could not be retrieved. {error || 'Route not found or access denied.'}
          </p>
          <Link
            href="/dashboard/employees"
            className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary/90 transition-all shadow-xl shadow-primary/20"
          >
            <ArrowLeft size={16} />
            Return to Directory
          </Link>
        </div>
      </div>
    );
  }

  return <EmployeeForm mode="edit" employee={employee} />;
}

export default function EditEmployeePage() {
  return (
    <ProtectedRoute>
      <EditEmployeeContent />
    </ProtectedRoute>
  );
}

// cache bust
