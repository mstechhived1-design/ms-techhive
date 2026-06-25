import { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://mstechhive.com';
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001';

// ─── Fetch all employee empIds for profile URLs ───────────────────────────────
async function getAllEmployeeIds(): Promise<{ empId: string; updatedAt?: string }[]> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/employees/public`, {
      next: { revalidate: 3600 }, // refresh sitemap every hour
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.data || []).map((emp: { empId: string; updatedAt?: string }) => ({
      empId: emp.empId,
      updatedAt: emp.updatedAt,
    }));
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();

  // ─── Static public pages ───────────────────────────────────────────────────
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/services`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/careers`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/products`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/industries`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/team`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  // ─── Dynamic employee profile pages ────────────────────────────────────────
  const employees = await getAllEmployeeIds();
  const employeePages: MetadataRoute.Sitemap = employees.map((emp) => ({
    url: `${SITE_URL}/profile/${emp.empId.toUpperCase()}`,
    lastModified: emp.updatedAt ? new Date(emp.updatedAt).toISOString() : now,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [...staticPages, ...employeePages];
}
