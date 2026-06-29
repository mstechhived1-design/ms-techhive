'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { EmployeeProfileView } from '@/components/employee/EmployeeProfileView';
import { Button } from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';

export default function AdminViewEmployeePage() {
  const params = useParams();
  const empId = params?.empid as string;
  const router = useRouter();

  if (!empId) return null;

  return (
    <div className="flex flex-col min-h-screen">
      <div className="p-3 border-b border-border bg-card sticky top-0 z-20 flex items-center gap-3">
        <button 
          onClick={() => router.back()}
          className="rounded-full w-9 h-9 border border-border text-foreground hover:bg-muted flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-xl font-black text-foreground">View Employee Profile</h1>
      </div>
      <div className="flex-1 relative bg-background">
        <EmployeeProfileView empId={empId} />
      </div>
    </div>
  );
}
