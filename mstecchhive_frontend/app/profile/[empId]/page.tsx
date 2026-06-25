// ─── SERVER COMPONENT (no 'use client') ───────────────────────────────────────
// This page runs on the server so Google can see the full employee name, title,
// department, and contact details in the HTML source — making it searchable.

import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProfileClientView from './ProfileClientView';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001';
const SITE_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://mstechhive.com';

// ─── Server-side fetch ────────────────────────────────────────────────────────
async function fetchEmployee(empId: string) {
  try {
    const res = await fetch(`${BACKEND_URL}/api/employees/profile/${empId.toUpperCase()}`, {
      // Revalidate every hour in production; instant update on demand
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

// ─── Dynamic SEO Metadata ─────────────────────────────────────────────────────
export async function generateMetadata(
  { params }: { params: Promise<{ empId: string }> }
): Promise<Metadata> {
  const { empId } = await params;
  const employee = await fetchEmployee(empId);

  if (!employee) {
    return {
      title: 'Employee Not Found | MS TechHive',
      description: 'The requested employee profile could not be found on MS TechHive.',
      robots: 'noindex',
    };
  }

  const fullName = `${employee.firstName} ${employee.lastName}`;
  const reversedName = `${employee.lastName} ${employee.firstName}`;
  const title = `${fullName} — ${employee.position || 'Employee'} | MS TechHive`;
  const description = [
    `Official digital profile of ${fullName},`,
    employee.position ? `${employee.position}` : '',
    employee.department ? `in ${employee.department} at MS TechHive.` : 'at MS TechHive.',
    employee.email ? `Email: ${employee.email}.` : '',
    employee.phone ? `Contact: ${employee.phone}.` : '',
  ].filter(Boolean).join(' ');

  const profileUrl = `${SITE_URL}/profile/${empId.toUpperCase()}`;
  const ogImage = employee.profileImage || `${SITE_URL}/images/hero-character.png`;

  return {
    title,
    description,
    keywords: [
      fullName,
      reversedName,
      employee.firstName,
      employee.lastName,
      `${fullName} MS TechHive`,
      `${fullName} ${employee.position || ''}`,
      'MS TechHive employee',
      'MSTechHive',
      'MS Tech Hive',
      employee.department || '',
      employee.position || '',
    ].filter(Boolean),
    openGraph: {
      title,
      description,
      url: profileUrl,
      siteName: 'MS TechHive',
      images: [{ url: ogImage, width: 400, height: 400, alt: `${fullName} — MS TechHive` }],
      type: 'profile',
    },
    twitter: {
      card: 'summary',
      title,
      description,
      images: [ogImage],
    },
    alternates: {
      canonical: profileUrl,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    },
  };
}

// ─── JSON-LD Person Schema ─────────────────────────────────────────────────────
function PersonJsonLd({ employee, empId }: { employee: Record<string, unknown>; empId: string }) {
  const firstName = employee.firstName as string;
  const lastName = employee.lastName as string;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: `${firstName} ${lastName}`,
    alternateName: `${lastName} ${firstName}`,
    givenName: firstName,
    familyName: lastName,
    jobTitle: employee.position || undefined,
    description: employee.bio || undefined,
    email: employee.email || undefined,
    telephone: employee.phone || undefined,
    image: employee.profileImage || undefined,
    url: `${SITE_URL}/profile/${empId.toUpperCase()}`,
    sameAs: [
      (employee.socialLinks as Record<string, string>)?.linkedin,
      (employee.socialLinks as Record<string, string>)?.github,
      (employee.socialLinks as Record<string, string>)?.twitter,
      (employee.socialLinks as Record<string, string>)?.instagram,
    ].filter(Boolean),
    worksFor: {
      '@type': 'Organization',
      name: 'MS TechHive',
      alternateName: ['MSTechHive', 'MS Tech Hive'],
      url: SITE_URL,
    },
    address: employee.correspondenceAddress
      ? { '@type': 'PostalAddress', streetAddress: employee.correspondenceAddress }
      : undefined,
    knowsAbout: (employee.skills as string[]) || undefined,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default async function PublicProfilePage(
  { params }: { params: Promise<{ empId: string }> }
) {
  const { empId } = await params;
  const employee = await fetchEmployee(empId);

  if (!employee) {
    notFound();
  }

  return (
    <>
      {/* JSON-LD structured data — Google reads this to understand who the person is */}
      <PersonJsonLd employee={employee} empId={empId} />

      {/* All interactive UI — photo gallery, WA share, save contact, etc. */}
      <ProfileClientView employee={employee} />
    </>
  );
}
