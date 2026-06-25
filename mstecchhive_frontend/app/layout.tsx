import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { SocketProvider } from "@/contexts/SocketContext";
import { FloatingNavbar } from "@/components/layout/FloatingNavbar";
import { Footer } from "@/components/layout/Footer";
import { ThemeProvider } from "@/components/theme-provider";
import ClickSpark from "@/components/ClickSpark";
import { ConditionalLayout } from "@/components/layout/ConditionalLayout";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://mstechhive.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'MS TechHive — Full Stack Software Development Company',
    template: '%s | MS TechHive',
  },
  description:
    'MS TechHive is a software development company specializing in full-stack development, IT solutions, web & mobile applications, and digital transformation services.',
  keywords: [
    'MS TechHive', 'MSTechHive', 'MS Tech Hive',
    'software development company', 'full stack development',
    'IT services', 'web development', 'mobile app development',
    'digital transformation', 'software company India',
    'Tirupati software company', 'Andhra Pradesh IT company',
  ],
  authors: [{ name: 'MS TechHive', url: SITE_URL }],
  creator: 'MS TechHive',
  publisher: 'MS TechHive',
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: 'MS TechHive',
    title: 'MS TechHive — Full Stack Software Development Company',
    description:
      'MS TechHive specializes in full-stack development, IT solutions, and digital transformation. Explore our services, team, and products.',
    images: [{ url: '/images/og-banner.png', width: 1200, height: 630, alt: 'MS TechHive' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MS TechHive — Full Stack Software Development Company',
    description: 'Full-stack development, IT solutions, and digital transformation by MS TechHive.',
    images: ['/images/og-banner.png'],
  },
  alternates: { canonical: SITE_URL },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  verification: {
    // Add your Google Search Console verification token here:
    // google: 'YOUR_GOOGLE_VERIFICATION_TOKEN',
  },
};

// ─── Company-wide JSON-LD Organization Schema ─────────────────────────────────
const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'MS TechHive',
  alternateName: ['MSTechHive', 'MS Tech Hive', 'MStech Hive'],
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
  description:
    'MS TechHive is a software development company specializing in full-stack development, web & mobile applications, IT solutions, and digital transformation.',
  foundingDate: '2020',
  areaServed: 'IN',
  serviceType: ['Software Development', 'Full Stack Development', 'IT Solutions', 'Web Development', 'Mobile App Development'],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer service',
    areaServed: 'IN',
    availableLanguage: ['English', 'Telugu'],
  },
  sameAs: [
    'https://www.linkedin.com/company/mstechhive',
  ],
};

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'MS TechHive',
  url: SITE_URL,
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/team?q={search_term_string}` },
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen`}
        suppressHydrationWarning
      >
        {/* Organization + Website JSON-LD — helps Google understand company identity */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false} // Force dark mode by ignoring system preference
          disableTransitionOnChange
        >
          <LanguageProvider>
            <AuthProvider>
              <SocketProvider>
                <ErrorBoundary>
                  <ClickSpark
                    sparkColor='#FCD34D'
                    sparkSize={10}
                    sparkRadius={20}
                    sparkCount={8}
                    duration={400}
                  >
                    <ConditionalLayout>
                      {children}
                    </ConditionalLayout>
                  </ClickSpark>
                </ErrorBoundary>
              </SocketProvider>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
