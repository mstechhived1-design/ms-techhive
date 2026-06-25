import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Our Services — Full Stack Development & IT Solutions | MS TechHive',
  description:
    'Explore MS TechHive\'s comprehensive services: full-stack web development, mobile app development, cloud solutions, UI/UX design, and digital transformation for businesses of all sizes.',
  keywords: [
    'MS TechHive services', 'full stack development services',
    'web development services', 'mobile app development',
    'cloud solutions', 'UI UX design', 'IT consulting',
    'software development services India', 'MSTechHive services',
  ],
  openGraph: {
    title: 'Our Services — Full Stack Development & IT Solutions | MS TechHive',
    description: 'Full-stack development, mobile apps, cloud, and digital transformation services by MS TechHive.',
    type: 'website',
  },
  alternates: {
    canonical: '/services',
  },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
