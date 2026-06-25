import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Our Products — Software Solutions by MS TechHive',
  description:
    'Discover MS TechHive\'s portfolio of software products — enterprise management systems, SaaS platforms, and custom solutions built for modern businesses.',
  keywords: [
    'MS TechHive products', 'MSTechHive software products',
    'enterprise software', 'SaaS products India',
    'software solutions', 'MS TechHive portfolio',
  ],
  openGraph: {
    title: 'Our Products — Software Solutions by MS TechHive',
    description: 'Enterprise software and SaaS products built by MS TechHive for modern businesses.',
    type: 'website',
  },
  alternates: {
    canonical: '/products',
  },
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
