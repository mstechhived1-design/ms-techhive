import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About MS TechHive — Our Story, Mission & Team',
  description:
    'Learn about MS TechHive — our founding story, mission, vision, values, and the talented team driving innovation in software development and IT solutions.',
  keywords: [
    'About MS TechHive', 'MS TechHive company', 'MSTechHive about',
    'software company about us', 'MS TechHive team', 'MS TechHive mission',
    'MS TechHive vision', 'IT company India', 'MS TechHive founders',
    'MS TechHive CEO', 'MS Tech Hive leadership',
  ],
  openGraph: {
    title: 'About MS TechHive — Our Story, Mission & Team',
    description: 'Discover MS TechHive — our mission, vision, values, and the team behind our success.',
    type: 'website',
  },
  alternates: {
    canonical: '/about',
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
