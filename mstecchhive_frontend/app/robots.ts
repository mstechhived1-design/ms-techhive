import { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://mstechhive.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        // Allow all search engines to crawl public pages
        userAgent: '*',
        allow: [
          '/',
          '/about',
          '/services',
          '/services/',
          '/contact',
          '/careers',
          '/careers/',
          '/products',
          '/products/',
          '/industries',
          '/industries/',
          '/team',
          '/team/',
          '/profile/',
        ],
        disallow: [
          '/tracker/',
          '/tracker',
          '/employee/',
          '/mstechhive/login',
          '/login',
          '/register',
          '/api/',
          '/_next/',
          '/dashboard/',
          '/admin/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
