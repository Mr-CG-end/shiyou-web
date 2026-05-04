import type { MetadataRoute } from 'next';
import { getBaseUrl } from '@/utils/Helpers';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();

  return ['', '/auth'].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));
}
