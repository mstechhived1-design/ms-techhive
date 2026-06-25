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
      <div className="p-6 border-b border-border bg-card sticky top-0 z-20 flex items-center gap-4">
        <Button 
          variant="outline" 
          onClick={() => router.back()} 
          className="rounded-full w-10 h-10 p-0 flex items-center justify-center"
        >
          <ArrowLeft size={18} />
        </Button>
        <h1 className="text-2xl font-black text-foreground">View Employee Profile</h1>
      </div>
      <div className="flex-1 relative bg-background">
        <EmployeeProfileView empId={empId} />
      </div>
    </div>
  );
}
