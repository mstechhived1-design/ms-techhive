'use client';

import React, { useEffect, useState } from 'react';
import { Search, Filter, X, Users, Building2 } from 'lucide-react';
import { departmentService, type Department } from '@/lib/services';

interface EmployeeFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  departmentFilter?: string;
  onDepartmentFilterChange?: (value: string) => void;
  totalCount: number;
  filteredCount: number;
}

export function EmployeeFilters({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  departmentFilter = '',
  onDepartmentFilterChange,
  totalCount,
  filteredCount,
}: EmployeeFiltersProps) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await departmentService.getDepartments({ status: 'active' });
        setDepartments(response.data || []);
      } catch (error) {
        console.error('Error fetching departments:', error);
      }
    };
    fetchDepartments();
  }, []);

  const hasActiveFilters = statusFilter !== 'all' || departmentFilter !== '' || searchTerm !== '';
  const activeFilterCount = [
    statusFilter !== 'all',
    departmentFilter !== '',
    searchTerm !== ''
  ].filter(Boolean).length;

  const clearAllFilters = () => {
    onSearchChange('');
    onStatusFilterChange('all');
    if (onDepartmentFilterChange) {
      onDepartmentFilterChange('');
    }
  };

  return (
    <div className="mb-8 space-y-4">
      {/* Main Search and Filter Bar */}
      <div className="bg-card border border-border rounded-2xl p-4 sm:p-6 shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Search Input */}
          <div className="lg:col-span-5 relative">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search by name, email, position..."
                className="w-full pl-12 pr-10 py-3.5 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium placeholder:text-muted-foreground"
              />
              {searchTerm && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded-lg transition-colors"
                >
                  <X size={16} className="text-muted-foreground" />
                </button>
              )}
            </div>
          </div>

          {/* Status Filter */}
          <div className="lg:col-span-3">
            <div className="relative">
              <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
              <select
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium appearance-none cursor-pointer"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
                <option value="former">Former Only</option>
              </select>
            </div>
          </div>

          {/* Department Filter */}
          <div className="lg:col-span-3">
            <div className="relative">
              <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
              <select
                value={departmentFilter}
                onChange={(e) => onDepartmentFilterChange?.(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium appearance-none cursor-pointer"
              >
                <option value="">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept._id} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter Toggle Button */}
          <div className="lg:col-span-1">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="w-full h-full px-4 py-3.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-xl font-medium transition-all flex items-center justify-center gap-2 border-2 border-primary/20"
            >
              <Filter size={20} />
              {activeFilterCount > 0 && (
                <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Results Summary and Clear Filters */}
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-3">
          <p className="text-sm font-medium text-muted-foreground">
            Showing <span className="text-primary font-bold">{filteredCount}</span> of{' '}
            <span className="font-bold text-foreground">{totalCount}</span> employees
          </p>
          {filteredCount !== totalCount && (
            <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-bold">
              Filtered
            </span>
          )}
        </div>

        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-all"
          >
            <X size={16} />
            Clear all filters
          </button>
        )}
      </div>

      {/* Active Filters Tags */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 px-2">
          {searchTerm && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-sm font-medium border border-primary/20">
              <Search size={14} />
              <span>"{searchTerm}"</span>
              <button
                onClick={() => onSearchChange('')}
                className="hover:bg-primary/20 rounded p-0.5 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {statusFilter !== 'all' && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 text-blue-600 rounded-lg text-sm font-medium border border-blue-500/20">
              <Users size={14} />
              <span className="capitalize">{statusFilter}</span>
              <button
                onClick={() => onStatusFilterChange('all')}
                className="hover:bg-blue-500/20 rounded p-0.5 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {departmentFilter && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 text-purple-600 rounded-lg text-sm font-medium border border-purple-500/20">
              <Building2 size={14} />
              <span>{departmentFilter}</span>
              <button
                onClick={() => onDepartmentFilterChange?.('')}
                className="hover:bg-purple-500/20 rounded p-0.5 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}