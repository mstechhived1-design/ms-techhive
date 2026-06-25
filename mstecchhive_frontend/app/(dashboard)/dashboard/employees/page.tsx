'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import type { Employee } from '@/types/employee.types';
import { Button } from '@/components/ui/Button';
import { motion } from 'framer-motion';
import { Plus, Users, Trash2, AlertTriangle, Lock, Copy, CheckCircle } from 'lucide-react';
import { employeeService } from '@/lib/services';
import { useToast, ToastContainer } from '@/components/ui/Toast';
import { VirtualizedEmployeeGrid } from '@/components/dashboard/VirtualizedEmployeeGrid';
import { EmployeeFilters } from '@/components/dashboard/EmployeeFilters';
import { useOptimizedEmployees } from '@/hooks/useOptimizedEmployees';
import Link from 'next/link';
import { Shield } from 'lucide-react';

function EmployeesContent() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  
  // Use optimized employee management hook
  const {
    employees,
    loading,
    error,
    updateEmployeeStatus,
    deleteEmployee: deleteEmployeeOptimized,
    filteredEmployees,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
  } = useOptimizedEmployees();

  const [departmentFilter, setDepartmentFilter] = React.useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ show: boolean; employee: Employee | null }>({
    show: false,
    employee: null
  });
  const [isDeleting, setIsDeleting] = useState(false);

  const [resetPasswordState, setResetPasswordState] = useState<{ 
    show: boolean; 
    employee: Employee | null; 
    newPassword: string;
    isResetting: boolean;
    success: boolean;
  }>({
    show: false,
    employee: null,
    newPassword: '',
    isResetting: false,
    success: false
  });

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user && !['admin', 'hr'].includes(user.role)) {
      router.push('/dashboard');
      return;
    }
  }, [user, router]);

  // Apply department filter on top of existing filters
  const finalFilteredEmployees = React.useMemo(() => {
    // If no department filter, return all filtered employees
    if (!departmentFilter || departmentFilter.trim() === '') {
      return filteredEmployees;
    }
    
    // Filter by exact department name match
    return filteredEmployees.filter(emp => {
      return emp.department && emp.department.trim() === departmentFilter.trim();
    });
  }, [filteredEmployees, departmentFilter]);

  const handleDepartmentFilterChange = React.useCallback((value: string) => {
    setDepartmentFilter(value);
  }, []);

  const handleViewEmployee = (empId: string) => {
    router.push(`/dashboard/employees/view/${empId}`);
  };

  const handleEditEmployee = (employee: Employee, e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/dashboard/employees/${employee._id}/edit`);
  };

  const handleDeleteEmployee = (employee: Employee, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (employee.status === 'active') {
      toast.warning(
        'Cannot Delete Active Employee',
        'Please set their status to "Inactive" or "Former" first.'
      );
      return;
    }

    setDeleteConfirm({ show: true, employee });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.employee) return;

    setIsDeleting(true);
    try {
      await deleteEmployeeOptimized(deleteConfirm.employee._id);
      setDeleteConfirm({ show: false, employee: null });
      toast.success(
        'Employee Deleted',
        `${deleteConfirm.employee.firstName} ${deleteConfirm.employee.lastName} has been removed.`
      );
    } catch (error: any) {
      console.error('Error deleting employee:', error);
      toast.error(
        'Delete Failed',
        error.message || 'Failed to delete employee. Please try again.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const cancelDelete = () => {
    setDeleteConfirm({ show: false, employee: null });
  };

  const handleResetPassword = (employee: Employee, e: React.MouseEvent) => {
    e.stopPropagation();
    setResetPasswordState({
      show: true,
      employee,
      newPassword: '',
      isResetting: false,
      success: false
    });
  };

  const confirmResetPassword = async () => {
    if (!resetPasswordState.employee || !resetPasswordState.newPassword) {
      toast.error('Please enter a new password');
      return;
    }

    setResetPasswordState(prev => ({ ...prev, isResetting: true }));
    try {
      await employeeService.adminResetPassword(resetPasswordState.employee._id, resetPasswordState.newPassword);
      
      setResetPasswordState(prev => ({ 
        ...prev, 
        isResetting: false, 
        success: true
      }));

      toast.success(
        'Password Reset',
        `Password for ${resetPasswordState.employee.firstName} has been updated.`
      );
    } catch (error: any) {
      console.error('Error resetting password:', error);
      toast.error(
        'Reset Failed',
        error.message || 'Failed to reset password. Please try again.'
      );
      setResetPasswordState(prev => ({ ...prev, isResetting: false }));
    }
  };

  const closeResetModal = () => {
    setResetPasswordState({ show: false, employee: null, newPassword: '', isResetting: false, success: false });
    setCopied(false);
  };

  const copyPassword = async () => {
    if (resetPasswordState.newPassword && resetPasswordState.success) {
      await navigator.clipboard.writeText(resetPasswordState.newPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStatusChange = async (employeeId: string, newStatus: 'active' | 'inactive' | 'former') => {
    try {
      await updateEmployeeStatus(employeeId, newStatus);
      toast.success(
        'Status Updated',
        `Employee status changed to ${newStatus}.`
      );
    } catch (error: any) {
      console.error('Error updating employee status:', error);
      toast.error(
        'Update Failed',
        error.message || 'Failed to update employee status.'
      );
    }
  };

  if (user && !['admin', 'hr'].includes(user.role)) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-yellow-500 flex items-center gap-2">
            Employee Management
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage your team members and their profiles</p>
        </div>
        <Link href="/dashboard/employees/new" className="px-4 py-2 bg-yellow-500 text-black rounded-lg text-sm font-semibold hover:bg-yellow-400 transition-colors flex items-center gap-2">
          <Plus size={16} />
          Add Employee
        </Link>
      </div>

      {/* Security Hub Link */}
      <div>
        <Link href="/dashboard/employees/security" className="group block">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 hover:border-yellow-500/50 transition-all duration-300">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
                  <Shield size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-0.5">Security Hub</h3>
                  <p className="text-zinc-400 text-sm">Manage active authentication codes and employee security resets</p>
                </div>
              </div>
              <span className="text-sm text-yellow-500 font-semibold group-hover:text-yellow-400">
                Open Security Center →
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Employee Filters */}
      <EmployeeFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        departmentFilter={departmentFilter}
        onDepartmentFilterChange={handleDepartmentFilterChange}
        totalCount={employees.length}
        filteredCount={finalFilteredEmployees.length}
      />

      {/* Employee Grid */}
      <VirtualizedEmployeeGrid
        employees={finalFilteredEmployees}
        onViewEmployee={handleViewEmployee}
        onEditEmployee={handleEditEmployee}
        onDeleteEmployee={handleDeleteEmployee}
        onStatusChange={handleStatusChange}
        onResetPassword={handleResetPassword}
        loading={loading}
      />
      
      {/* Toast Container */}
      <ToastContainer toasts={toast.toasts} onClose={toast.removeToast} />
      
      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && deleteConfirm.employee && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={cancelDelete}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-card border border-border rounded-3xl p-8 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mx-auto mb-6">
                <Trash2 className="text-destructive" size={32} />
              </div>
              
              <h2 className="text-2xl font-black text-foreground mb-3">
                Delete Employee
              </h2>
              
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete{' '}
                <span className="font-bold text-foreground">
                  {deleteConfirm.employee.firstName} {deleteConfirm.employee.lastName}
                </span>
                ? This action cannot be undone.
              </p>

              <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-4 mb-6">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="text-destructive shrink-0 mt-0.5" size={16} />
                  <div className="text-left">
                    <p className="text-sm font-bold text-destructive mb-1">Warning</p>
                    <p className="text-xs text-destructive/80">
                      This will permanently remove all employee data, including profile information, 
                      gallery images, and achievements.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  onClick={cancelDelete}
                  className="flex-1"
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={confirmDelete}
                  isLoading={isDeleting}
                  className="flex-1 bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                >
                  {isDeleting ? 'Deleting...' : 'Delete Employee'}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Reset Password Modal */}
      {resetPasswordState.show && resetPasswordState.employee && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={closeResetModal}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-card border border-border rounded-3xl p-8 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-6">
                <Lock className="text-primary" size={32} />
              </div>
              
              <h2 className="text-2xl font-black text-foreground mb-3">
                Reset Password
              </h2>
              
              {!resetPasswordState.success ? (
                <>
                  <p className="text-muted-foreground mb-6">
                    Set a new password for{' '}
                    <span className="font-bold text-foreground">
                      {resetPasswordState.employee.firstName} {resetPasswordState.employee.lastName}
                    </span>.
                  </p>

                  <div className="space-y-4 mb-6">
                    <div className="text-left">
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1.5 block">
                        New Password
                      </label>
                      <input
                        type="text"
                        value={resetPasswordState.newPassword}
                        onChange={(e) => setResetPasswordState(prev => ({ ...prev, newPassword: e.target.value }))}
                        placeholder="Enter secure password..."
                        className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                        autoFocus
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="secondary"
                      onClick={closeResetModal}
                      className="flex-1"
                      disabled={resetPasswordState.isResetting}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      onClick={confirmResetPassword}
                      isLoading={resetPasswordState.isResetting}
                      disabled={!resetPasswordState.newPassword}
                      className="flex-1"
                    >
                      Update Password
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-muted-foreground mb-6">
                    Password has been updated successfully.
                  </p>

                  <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 mb-6 relative group">
                    <div className="flex flex-col items-center">
                      <p className="text-xs font-bold text-primary/60 uppercase tracking-widest mb-2">New Password</p>
                      <code className="text-2xl font-mono font-bold text-primary select-all break-all">
                        {resetPasswordState.newPassword}
                      </code>
                    </div>
                    <button
                      onClick={copyPassword}
                      className="absolute top-2 right-2 p-2 rounded-lg bg-background border border-border/50 hover:bg-muted transition-colors"
                      title="Copy to clipboard"
                    >
                      {copied ? <CheckCircle size={16} className="text-green-500" /> : <Copy size={16} />}
                    </button>
                  </div>

                  <Button
                    variant="primary"
                    onClick={closeResetModal}
                    className="w-full"
                  >
                    Close
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

export default function EmployeesPage() {
  return (
    <ProtectedRoute>
      <EmployeesContent />
    </ProtectedRoute>
  );
}

// cache bust
