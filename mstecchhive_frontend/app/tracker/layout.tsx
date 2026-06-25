import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MS Tracker | MSTechHive',
  description: 'Internal tracking and payroll portal',
  robots: 'noindex, nofollow', // Ensure it's hidden from search engines
};

export default function TrackerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-yellow-500 selection:text-black">
      {/* Tracker specific layout wrapper */}
      <main>{children}</main>
    </div>
  );
}
