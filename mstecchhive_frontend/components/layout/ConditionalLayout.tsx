'use client';

import { usePathname } from 'next/navigation';
import { FloatingNavbar } from './FloatingNavbar';
import { Footer } from './Footer';

export function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  // Hide navbar and footer for dashboard, employee pages, team pages, and tracker dashboard
  const isDashboardPage = pathname?.startsWith('/dashboard');
  const isEmployeePage = pathname?.startsWith('/employee') && !pathname?.startsWith('/employee/login');
  const isTeamPage = pathname?.startsWith('/team/');
  const isTrackerProtectedPage = pathname?.startsWith('/tracker/dashboard') || pathname?.startsWith('/tracker/admin') || pathname?.startsWith('/tracker/edit-profile');
  const isPublicProfilePage = pathname?.startsWith('/profile/');
  
  const showNavbarAndFooter = !isDashboardPage && !isEmployeePage && !isTeamPage && !isTrackerProtectedPage && !isPublicProfilePage;

  if (showNavbarAndFooter) {
    return (
      <div className="flex flex-col min-h-screen">
        <FloatingNavbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    );
  }

  return <div className="min-h-screen">{children}</div>;
}

