import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Meet Our Team — MS TechHive Employees & Professionals',
  description:
    'Meet the talented team behind MS TechHive — developers, designers, and IT professionals dedicated to delivering world-class software solutions.',
  keywords: [
    'MS TechHive team', 'MS TechHive employees',
    'MSTechHive developers', 'MS TechHive staff',
    'MS TechHive professionals', 'software developers India',
    'MS Tech Hive team members',
  ],
  openGraph: {
    title: 'Meet Our Team — MS TechHive Employees & Professionals',
    description: 'Meet the talented developers and professionals at MS TechHive.',
    type: 'website',
  },
  alternates: {
    canonical: '/team',
  },
};

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
