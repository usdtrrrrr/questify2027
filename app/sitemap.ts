// app/sitemap.ts — Dynamic Next.js Sitemap Configuration listing all public routes & tests
import { MetadataRoute } from 'next';
import { testRepo } from '@/lib/repository';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXTAUTH_URL || 'https://questify.edu.vn';

  // Static public routes
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/quests`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/auth/signin`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  // Dynamic public test routes
  try {
    const tests = await testRepo.listTests();
    const publicTests = tests.filter(t => t.isPublic !== false && t.visibility !== 'private');

    const testRoutes: MetadataRoute.Sitemap = publicTests.map((t) => ({
      url: `${baseUrl}/quest/${encodeURIComponent(t.id || t._id)}`,
      lastModified: t.createdAt ? new Date(t.createdAt) : new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    return [...staticRoutes, ...testRoutes];
  } catch (error) {
    console.error('Error generating dynamic test sitemap:', error);
    return staticRoutes;
  }
}
