'use client';

import React, { memo, useMemo, useCallback } from 'react';
import { motion, Variants } from 'framer-motion';
import { OptimizedEmployeeCard } from './OptimizedEmployeeCard';
import type { Employee } from '@/types/employee.types';
import { Skeleton } from '@/components/ui/skeleton';

interface VirtualizedEmployeeGridProps {
  employees: Employee[];
  onViewEmployee: (empId: string) => void;
  onEditEmployee: (employee: Employee, e: React.MouseEvent) => void;
  onDeleteEmployee: (employee: Employee, e: React.MouseEvent) => void;
  onStatusChange: (employeeId: string, newStatus: 'active' | 'inactive' | 'former') => void;
  onResetPassword: (employee: Employee, e: React.MouseEvent) => void;
  loading?: boolean;
}

// Memoized grid component
export const VirtualizedEmployeeGrid = memo(function VirtualizedEmployeeGrid({
  employees,
  onViewEmployee,
  onEditEmployee,
  onDeleteEmployee,
  onStatusChange,
  onResetPassword,
  loading = false
}: VirtualizedEmployeeGridProps) {
  
  // Memoized animation variants
  const containerVariants: Variants = useMemo(() => ({
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05, // Reduced from 0.1 for faster animations
        delayChildren: 0.05    // Reduced from 0.1
      }
    }
  }), []);

  const itemVariants: Variants = useMemo(() => ({
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } // Reduced from 0.6
    }
  }), []);

  // Memoized callbacks to prevent re-creation
  const handleViewEmployee = useCallback((empId: string) => {
    onViewEmployee(empId);
  }, [onViewEmployee]);

  const handleEditEmployee = useCallback((employee: Employee, e: React.MouseEvent) => {
    onEditEmployee(employee, e);
  }, [onEditEmployee]);

  const handleDeleteEmployee = useCallback((employee: Employee, e: React.MouseEvent) => {
    onDeleteEmployee(employee, e);
  }, [onDeleteEmployee]);

  const handleStatusChange = useCallback((employeeId: string, newStatus: 'active' | 'inactive' | 'former') => {
    onStatusChange(employeeId, newStatus);
  }, [onStatusChange]);

  const handleResetPassword = useCallback((employee: Employee, e: React.MouseEvent) => {
    onResetPassword(employee, e);
  }, [onResetPassword]);

  // Memoized employee cards to prevent unnecessary re-renders
  const employeeCards = useMemo(() => {
    return employees.map((employee) => (
      <OptimizedEmployeeCard
        key={employee._id}
        employee={employee}
        onView={handleViewEmployee}
        onEdit={handleEditEmployee}
        onDelete={handleDeleteEmployee}
        onStatusChange={handleStatusChange}
        onResetPassword={handleResetPassword}
        itemVariants={itemVariants}
      />
    ));
  }, [employees, handleViewEmployee, handleEditEmployee, handleDeleteEmployee, handleStatusChange, handleResetPassword, itemVariants]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-4 sm:p-8 space-y-6">
            <div className="flex flex-col items-center gap-4">
              <Skeleton className="w-28 h-28 rounded-full" />
              <div className="space-y-2 text-center w-full">
                <Skeleton className="h-6 w-3/4 mx-auto" />
                <Skeleton className="h-4 w-1/2 mx-auto" />
              </div>
            </div>
            <div className="space-y-3 pt-6 border-t border-border/50">
              <Skeleton className="h-5 w-40" />
              <div className="flex gap-2">
                <Skeleton className="h-10 flex-1 rounded-xl" />
                <Skeleton className="h-10 w-10 rounded-xl" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (employees.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-6 sm:p-12 text-center"
      >
        <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">👥</span>
        </div>
        <p className="text-lg text-muted-foreground font-medium">
          No employees found. Add your first employee to get started.
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      layout // Enable layout animations
    >
      {employeeCards}
    </motion.div>
  );
});

// Display name for debugging
VirtualizedEmployeeGrid.displayName = 'VirtualizedEmployeeGrid';