'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { employeeService } from '@/lib/services';
import type { Employee } from '@/types/employee.types';

interface UseOptimizedEmployeesReturn {
  employees: Employee[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  updateEmployeeStatus: (employeeId: string, status: 'active' | 'inactive' | 'former') => Promise<void>;
  deleteEmployee: (employeeId: string) => Promise<void>;
  filteredEmployees: Employee[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
}

export function useOptimizedEmployees(): UseOptimizedEmployeesReturn {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Memoized filtered employees to prevent unnecessary recalculations
  const filteredEmployees = useMemo(() => {
    let filtered = employees;

    // Apply search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(employee => 
        employee.firstName.toLowerCase().includes(term) ||
        employee.lastName.toLowerCase().includes(term) ||
        employee.email.toLowerCase().includes(term) ||
        employee.empId.toLowerCase().includes(term) ||
        employee.position.toLowerCase().includes(term) ||
        (employee.department && employee.department.toLowerCase().includes(term))
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(employee => employee.status === statusFilter);
    }

    return filtered;
  }, [employees, searchTerm, statusFilter]);

  // Fetch employees with error handling and caching
  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if we have cached data that's less than 5 minutes old
      const cacheKey = 'employees_cache';
      const cacheTimeKey = 'employees_cache_time';
      const cachedData = localStorage.getItem(cacheKey);
      const cacheTime = localStorage.getItem(cacheTimeKey);
      
      if (cachedData && cacheTime) {
        const age = Date.now() - parseInt(cacheTime);
        if (age < 5 * 60 * 1000) { // 5 minutes
          setEmployees(JSON.parse(cachedData));
          setLoading(false);
          return;
        }
      }

      const data = await employeeService.getEmployees();
      setEmployees(data);
      
      // Cache the data
      localStorage.setItem(cacheKey, JSON.stringify(data));
      localStorage.setItem(cacheTimeKey, Date.now().toString());
      
    } catch (err: any) {
      console.error('Error fetching employees:', err);
      setError(err.message || 'Failed to fetch employees');
      
      // Try to use cached data as fallback
      const cachedData = localStorage.getItem('employees_cache');
      if (cachedData) {
        setEmployees(JSON.parse(cachedData));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Optimistic update for status changes
  const updateEmployeeStatus = useCallback(async (employeeId: string, status: 'active' | 'inactive' | 'former') => {
    // Optimistic update
    setEmployees(prev => prev.map(emp => 
      emp._id === employeeId ? { ...emp, status } : emp
    ));

    try {
      await employeeService.updateEmployee(employeeId, { status });
      
      // Clear cache to ensure fresh data on next fetch
      localStorage.removeItem('employees_cache');
      localStorage.removeItem('employees_cache_time');
      
    } catch (err: any) {
      console.error('Error updating employee status:', err);
      // Revert optimistic update
      await fetchEmployees();
      throw err;
    }
  }, [fetchEmployees]);

  // Optimistic delete
  const deleteEmployee = useCallback(async (employeeId: string) => {
    // Optimistic update
    const employeeToDelete = employees.find(emp => emp._id === employeeId);
    setEmployees(prev => prev.filter(emp => emp._id !== employeeId));

    try {
      await employeeService.deleteEmployee(employeeId);
      
      // Clear cache
      localStorage.removeItem('employees_cache');
      localStorage.removeItem('employees_cache_time');
      
    } catch (err: any) {
      console.error('Error deleting employee:', err);
      // Revert optimistic update
      if (employeeToDelete) {
        setEmployees(prev => [...prev, employeeToDelete]);
      }
      throw err;
    }
  }, [employees]);

  // Debounced search to prevent excessive filtering
  const debouncedSetSearchTerm = useCallback((term: string) => {
    const timeoutId = setTimeout(() => {
      setSearchTerm(term);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  // Refetch function
  const refetch = useCallback(async () => {
    // Clear cache and fetch fresh data
    localStorage.removeItem('employees_cache');
    localStorage.removeItem('employees_cache_time');
    await fetchEmployees();
  }, [fetchEmployees]);

  return {
    employees,
    loading,
    error,
    refetch,
    updateEmployeeStatus,
    deleteEmployee,
    filteredEmployees,
    searchTerm,
    setSearchTerm: debouncedSetSearchTerm,
    statusFilter,
    setStatusFilter,
  };
}