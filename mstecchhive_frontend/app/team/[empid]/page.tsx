// ─── SERVER COMPONENT (no 'use client') ───────────────────────────────────────
// This page runs on the server so Google can see the full employee name, title,
// department, and contact details in the HTML source — making it searchable.

import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TeamClientView from './TeamClientView';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001';
const SITE_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://mstechhive.com';

// ─── Server-side fetch ────────────────────────────────────────────────────────
async function fetchEmployee(empId: string) {
  try {
    const res = await fetch(`${BACKEND_URL}/api/employees/profile/${empId.toUpperCase()}`, {
      next: { revalidate: 3600 }, // Cache on CDN for 1 hour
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
  { params }: { params: Promise<{ empid: string }> }
): Promise<Metadata> {
  const { empid } = await params;
  const employee = await fetchEmployee(empid);

  if (!employee) {
    return {
      title: 'Team Member Not Found | MS TechHive',
      description: 'The requested team member profile could not be found.',
      robots: 'noindex',
    };
  }

  const fullName = `${employee.firstName} ${employee.lastName}`;
  const reversedName = `${employee.lastName} ${employee.firstName}`;
  const title = `${fullName} — ${employee.position || 'Team Member'} | MS TechHive`;
  const description = [
    `Meet ${fullName},`,
    employee.position ? `${employee.position}` : '',
    employee.department ? `in ${employee.department} at MS TechHive.` : 'at MS TechHive.',
    employee.bio ? `${employee.bio.slice(0, 120)}...` : '',
  ].filter(Boolean).join(' ');

  const profileUrl = `${SITE_URL}/team/${empid.toLowerCase()}`;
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
      'MS TechHive team member',
      'MSTechHive team',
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
    },
  };
}

// ─── JSON-LD Person Schema ─────────────────────────────────────────────────────
function PersonJsonLd({ employee, empid }: { employee: any; empid: string }) {
  const firstName = employee.firstName;
  const lastName = employee.lastName;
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
    url: `${SITE_URL}/team/${empid.toLowerCase()}`,
    sameAs: [
      employee.socialLinks?.linkedin,
      employee.socialLinks?.github,
      employee.socialLinks?.twitter,
      employee.socialLinks?.instagram,
    ].filter(Boolean),
    worksFor: {
      '@type': 'Organization',
      name: 'MS TechHive',
      alternateName: ['MSTechHive', 'MS Tech Hive'],
      url: SITE_URL,
    },
    knowsAbout: employee.skills || undefined,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default async function TeamMemberPage(
  { params }: { params: Promise<{ empid: string }> }
) {
  const { empid } = await params;
  const employee = await fetchEmployee(empid);

  if (!employee) {
    notFound();
  }

  return (
    <>
      <PersonJsonLd employee={employee} empid={empid} />
      <TeamClientView empId={empid} />
    </>
  );
}