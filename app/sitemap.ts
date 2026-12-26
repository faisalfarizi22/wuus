import type { MetadataRoute } from 'next';
import { conceptCatalog } from '@/lib/concept-catalog';
import { publishedPosts } from '@/lib/blog-content';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    ...['', '/properti-3d', '/properti-3d/katalog', '/contoh', '/paket', '/hospitality', '/review', '/blog', '/hospitality/privacy', '/hospitality/terms', '/kebijakan-privasi', '/syarat-ketentuan']
      .map(path => ({ url: `https://webuntukusaha.com${path}` })),
    ...conceptCatalog.map(({ slug }) => ({ url: `https://webuntukusaha.com/contoh/${slug}` })),
    ...(await publishedPosts()).map(post => ({ url: `https://webuntukusaha.com/blog/${post.slug}`, lastModified: post.publishedAt })),
  ];
}
