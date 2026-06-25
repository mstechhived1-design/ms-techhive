import type { Metadata } from 'next';

// Private employee portal — must not appear in search results
export const metadata: Metadata = {
  robots: 'noindex, nofollow',
  title: 'Employee Portal | MS TechHive',
};

export default function EmployeeLayout({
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
