import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact MS TechHive — Get in Touch',
  description:
    'Contact MS TechHive for software development, IT solutions, partnerships, or general inquiries. Reach us by phone, email, or visit our office.',
  keywords: [
    'contact MS TechHive', 'MS TechHive contact', 'MSTechHive email',
    'MS TechHive phone', 'MS TechHive office address',
    'get in touch MS TechHive', 'MS TechHive location',
  ],
  openGraph: {
    title: 'Contact MS TechHive — Get in Touch',
    description: 'Reach MS TechHive by phone, email, or visit our office. We are here to help.',
    type: 'website',
  },
  alternates: {
    canonical: '/contact',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
