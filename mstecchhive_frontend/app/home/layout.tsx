import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MS TechHive — Software Development & IT Solutions',
  description:
    'MS TechHive delivers cutting-edge full-stack development, IT solutions, web & mobile applications, and digital transformation services. Partner with us to build your vision.',
  keywords: [
    'MS TechHive', 'MSTechHive', 'software development',
    'full stack development', 'IT solutions', 'web development',
    'mobile app development', 'digital transformation', 'India',
  ],
  openGraph: {
    title: 'MS TechHive — Software Development & IT Solutions',
    description: 'Delivering full-stack development, IT solutions, and digital transformation.',
    type: 'website',
  },
  alternates: {
    canonical: '/',
  },
};

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
