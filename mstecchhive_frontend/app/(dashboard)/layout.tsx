import type { Metadata } from 'next';

// Internal dashboard — must not appear in search results
export const metadata: Metadata = {
  robots: 'noindex, nofollow',
  title: 'Dashboard | MS TechHive',
};

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen">
      {children}
    </div>
  );
}
