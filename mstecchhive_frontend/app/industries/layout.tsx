import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Industries We Serve — MS TechHive',
  description:
    'MS TechHive serves multiple industries including healthcare, education, finance, retail, logistics, and more with tailored software solutions and IT services.',
  keywords: [
    'MS TechHive industries', 'software for healthcare',
    'education technology', 'fintech software', 'retail software',
    'logistics software', 'industry solutions MS TechHive',
  ],
  openGraph: {
    title: 'Industries We Serve — MS TechHive',
    description: 'Custom software solutions for healthcare, education, finance, retail, and more.',
    type: 'website',
  },
  alternates: {
    canonical: '/industries',
  },
};

export default function IndustriesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
