'use client';

import React, { useEffect, useState } from 'react';
import { useSocket } from '@/contexts/SocketContext';
import { apiClient } from '@/lib/services';
import { Briefcase, Mail, FileText, Users, TrendingUp, Calendar, Plus, Activity } from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardData {
  jobs?: any;
  contacts?: any;
  employees?: any;
  applications?: any;
  popularJobs?: Array<{ _id: string; title: string; applicationsCount: number }>;
  recentActivity?: Array<any>;
  messagesByDay?: Array<{ date: string; count: number }>;
}

export default function DashboardOverview() {
  const { socket, isConnected } = useSocket();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get<DashboardData>('/stats/dashboard');
      setDashboardData(response.data || {});
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setDashboardData({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('application:new', fetchDashboardData);
    socket.on('contact:new', fetchDashboardData);

    return () => {
      socket.off('application:new', fetchDashboardData);
      socket.off('contact:new', fetchDashboardData);
    };
  }, [socket]);

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-card border border-border rounded-lg p-6 space-y-4">
              <Skeleton className="h-10 w-10 rounded" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  const jobStats = dashboardData?.jobs || {};
  const contactStats = dashboardData?.contacts || {};
  const employeeStats = dashboardData?.employees || {};
  const applicationStats = dashboardData?.applications || {};
  const popularJobs = dashboardData?.popularJobs || [];
  const messagesByDay = dashboardData?.messagesByDay || [];
  const recentActivity = dashboardData?.recentActivity || [];

  const statCards = [
    {
      title: 'Applications Today',
      value: applicationStats?.today || 0,
      icon: TrendingUp,
      color: 'text-blue-600',
      bg: 'bg-blue-500/10',
      change: applicationStats?.todayChange,
    },
    {
      title: 'Applications This Month',
      value: applicationStats?.thisMonth || 0,
      icon: FileText,
      color: 'text-purple-600',
      bg: 'bg-purple-500/10',
      change: applicationStats?.monthChange,
    },
    {
      title: 'Messages Today',
      value: contactStats?.today || 0,
      icon: Mail,
      color: 'text-green-600',
      bg: 'bg-green-500/10',
      change: contactStats?.todayChange,
    },
    {
      title: 'Active Employees',
      value: employeeStats?.active || 0,
      icon: Users,
      color: 'text-orange-600',
      bg: 'bg-orange-500/10',
      total: employeeStats?.total,
    },
  ];

  const maxMessages = messagesByDay.length > 0 
    ? Math.max(...messagesByDay.map((d: any) => d.count || 0)) 
    : 1;

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } catch {
      return dateString;
    }
  };

  const formatTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = Date.now();
      const diff = now - date.getTime();
      
      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);
      
      if (minutes < 1) return 'Just now';
      if (minutes < 60) return `${minutes}m ago`;
      if (hours < 24) return `${hours}h ago`;
      return `${days}d ago`;
    } catch {
      return 'Recently';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-yellow-500 flex items-center gap-2">Dashboard Overview</h1>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm">Welcome back to MS Tech Hive Admin</p>
        </div>
        <Link
          href="/dashboard/jobs/new"
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 font-medium"
        >
          <Plus size={20} />
          <span>Post a Job</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.title}
              className="bg-card border border-border rounded-lg p-3 md:p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-lg ${stat.bg} flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                {stat.change !== undefined && stat.change !== null && (
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${
                    stat.change > 0 ? 'bg-green-500/10 text-green-600' : 
                    stat.change < 0 ? 'bg-red-500/10 text-red-600' :
                    'bg-gray-500/10 text-gray-600'
                  }`}>
                    {stat.change > 0 ? '+' : ''}{stat.change}%
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                  {stat.total !== undefined && (
                    <span className="text-sm text-muted-foreground">/ {stat.total}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* Most Popular Jobs by Applications */}
        <div className="bg-card border border-border rounded-lg p-3 md:p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground">Most Popular Jobs</h2>
            <Link href="/dashboard/jobs" className="text-sm text-primary hover:underline">
              View All
            </Link>
          </div>
          {popularJobs.length > 0 ? (
            <div className="space-y-4">
              {popularJobs.slice(0, 5).map((job: any, index: number) => (
                <div key={job._id || index} className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-bold text-primary">{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{job.title}</p>
                    <p className="text-sm text-muted-foreground">{job.applicationsCount || 0} applications</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Briefcase className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No job data available yet</p>
            </div>
          )}
        </div>

        {/* Messages by Day Chart */}
        <div className="bg-card border border-border rounded-lg p-3 md:p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground">Messages This Week</h2>
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Last 7 days</span>
            </div>
          </div>
          {messagesByDay.length > 0 ? (
            <div className="space-y-4">
              {messagesByDay.slice(0, 7).map((day: any, index: number) => (
                <div key={index} className="flex items-center gap-4">
                  <span className="text-sm font-medium text-muted-foreground w-12">
                    {formatDate(day.date)}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-muted rounded-full h-8 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-blue-600 h-full flex items-center justify-end pr-2"
                          style={{ width: `${Math.max((day.count / maxMessages) * 100, 5)}%` }}
                        >
                          {day.count > 0 && (
                            <span className="text-xs font-semibold text-white">{day.count}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Mail className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No message data available yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Application Trends */}
      <div className="bg-card border border-border rounded-lg p-3 md:p-6">
        <h2 className="text-xl font-bold text-foreground mb-6">Application Trends</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm font-medium text-muted-foreground mb-2">Pending Review</p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold text-foreground">{applicationStats?.pending || 0}</p>
              <span className="text-sm text-orange-600">Needs attention</span>
            </div>
          </div>
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm font-medium text-muted-foreground mb-2">Shortlisted</p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold text-foreground">{applicationStats?.shortlisted || 0}</p>
              <span className="text-sm text-blue-600">Under review</span>
            </div>
          </div>
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm font-medium text-muted-foreground mb-2">Total Applications</p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold text-foreground">{applicationStats?.total || 0}</p>
              <span className="text-sm text-green-600">All time</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-card border border-border rounded-lg p-3 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-foreground">Recent Activity</h2>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-lg">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm font-medium text-foreground">
              {isConnected ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>
        {recentActivity.length > 0 ? (
          <div className="space-y-3">
            {recentActivity.slice(0, 5).map((activity: any, index: number) => {
              const iconConfig = {
                application: { icon: FileText, color: 'text-blue-600', bg: 'bg-blue-500/10' },
                contact: { icon: Mail, color: 'text-green-600', bg: 'bg-green-500/10' },
                job: { icon: Briefcase, color: 'text-purple-600', bg: 'bg-purple-500/10' },
              };
              const config = iconConfig[activity.type as keyof typeof iconConfig] || iconConfig.application;
              const ActivityIcon = config.icon;

              return (
                <div key={index} className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                  <div className={`w-8 h-8 rounded-full ${config.bg} flex items-center justify-center flex-shrink-0`}>
                    <ActivityIcon size={16} className={config.color} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{activity.description}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatTime(activity.createdAt)}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No recent activity</p>
          </div>
        )}
      </div>
    </div>
  );
}

// cache bust

// cache bust
