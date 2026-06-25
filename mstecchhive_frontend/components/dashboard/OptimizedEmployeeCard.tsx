'use client';

import React, { memo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Users, Briefcase, Building, Trash2, AlertTriangle, Edit, Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Employee } from '@/types/employee.types';

interface OptimizedEmployeeCardProps {
  employee: Employee;
  onView: (empId: string) => void;
  onEdit: (employee: Employee, e: React.MouseEvent) => void;
  onDelete: (employee: Employee, e: React.MouseEvent) => void;
  onStatusChange: (employeeId: string, newStatus: 'active' | 'inactive' | 'former') => void;
  onResetPassword: (employee: Employee, e: React.MouseEvent) => void;
  itemVariants: any;
}

// Memoized component to prevent unnecessary re-renders
export const OptimizedEmployeeCard = memo(function OptimizedEmployeeCard({
  employee,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
  onResetPassword,
  itemVariants
}: OptimizedEmployeeCardProps) {
  
  // Memoized callbacks to prevent re-creation on every render
  const handleView = useCallback(() => {
    onView(employee.empId);
  }, [onView, employee.empId]);

  const handleEdit = useCallback((e: React.MouseEvent) => {
    onEdit(employee, e);
  }, [onEdit, employee]);

  const handleDelete = useCallback((e: React.MouseEvent) => {
    onDelete(employee, e);
  }, [onDelete, employee]);

  const handleStatusChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    onStatusChange(employee._id, e.target.value as 'active' | 'inactive' | 'former');
  }, [onStatusChange, employee._id]);

  const handleResetPassword = useCallback((e: React.MouseEvent) => {
    onResetPassword(employee, e);
  }, [onResetPassword, employee]);

  // Memoized status class calculation
  const statusClass = React.useMemo(() => {
    switch (employee.status) {
      case 'active':
        return 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20';
      case 'inactive':
        return 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border border-yellow-500/20';
      default:
        return 'bg-muted text-muted-foreground border border-border';
    }
  }, [employee.status]);

  // Memoized image error handler
  const handleImageError = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const target = e.target as HTMLImageElement;
    if (target.src !== `${window.location.origin}/images/hero-character.png`) {
      target.src = '/images/hero-character.png';
    }
  }, []);

  const canDelete = employee.status === 'inactive' || employee.status === 'former';

  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -8, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="group"
      layout // Enable layout animations for smooth transitions
    >
      <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-4 sm:p-6 h-full hover:border-primary/40 hover:shadow-2xl transition-all duration-300">
        <div className="text-center mb-6">
          <div className="w-28 h-28 mx-auto rounded-full overflow-hidden border-4 border-primary/30 mb-4 ring-4 ring-primary/10 group-hover:ring-primary/20 transition-all">
            <img
              src={employee.profileImage || '/images/hero-character.png'}
              alt={`${employee.firstName} ${employee.lastName}`}
              className="w-full h-full object-cover"
              onError={handleImageError}
              loading="lazy" // Lazy load images for better performance
              decoding="async" // Async image decoding
            />
          </div>
          <h3 className="text-xl font-black text-foreground mb-2">
            {employee.firstName} {employee.lastName}
          </h3>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 mb-3">
            <span className="text-xs font-bold text-primary tracking-wider uppercase">
              {employee.empId}
            </span>
          </div>
          <div className="flex items-center justify-center gap-2 text-muted-foreground mb-2">
            <Briefcase size={14} />
            <p className="text-sm font-medium">
              {employee.position}
            </p>
          </div>
          {employee.department && (
            <div className="flex items-center justify-center gap-2 text-muted-foreground/80">
              <Building size={14} />
              <p className="text-xs">
                {employee.department}
              </p>
            </div>
          )}
        </div>
        
        {/* Status and Actions */}
        <div className="pt-4 border-t border-border/50 space-y-4">
          <div className="flex items-center justify-between">
            <span className={`inline-block px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${statusClass}`}>
              {employee.status}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleView}
              className="flex-1 flex items-center justify-center gap-2"
            >
              <Users size={14} />
              View
            </Button>
            
            <Button
              variant="secondary"
              size="sm"
              onClick={handleEdit}
              className="flex items-center justify-center gap-2"
            >
              <Edit size={14} />
              Edit
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleResetPassword}
              className="flex items-center justify-center gap-2 text-primary hover:bg-primary/10 border-primary/20"
              title="Reset Password"
            >
              <Lock size={14} />
            </Button>
            
            {/* Status Change Dropdown for Active Employees */}
            {employee.status === 'active' && (
              <select
                value={employee.status}
                onChange={handleStatusChange}
                className="px-3 py-1.5 text-xs font-bold border border-border rounded-lg bg-background hover:bg-muted transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="former">Former</option>
              </select>
            )}
            
            {/* Delete Button - Only show for inactive/former employees */}
            {canDelete && (
              <>
                <select
                  value={employee.status}
                  onChange={handleStatusChange}
                  className="px-3 py-1.5 text-xs font-bold border border-border rounded-lg bg-background hover:bg-muted transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="former">Former</option>
                </select>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleDelete}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
                >
                  <Trash2 size={14} />
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
});

// Display name for debugging
OptimizedEmployeeCard.displayName = 'OptimizedEmployeeCard';