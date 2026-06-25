import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Careers at MS TechHive — Join Our Team',
  description:
    'Explore career opportunities at MS TechHive. We are hiring full stack developers, UI/UX designers, and IT professionals. Apply now and be part of a growing tech company.',
  keywords: [
    'MS TechHive careers', 'jobs at MSTechHive', 'MS TechHive hiring',
    'software developer jobs', 'full stack developer jobs India',
    'IT jobs Tirupati', 'tech jobs Andhra Pradesh',
    'MSTechHive jobs', 'work at MS TechHive',
  ],
  openGraph: {
    title: 'Careers at MS TechHive — Join Our Team',
    description: 'We are hiring! Explore open positions at MS TechHive and build your tech career.',
    type: 'website',
  },
  alternates: {
    canonical: '/careers',
  },
};

export default function CareersLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
