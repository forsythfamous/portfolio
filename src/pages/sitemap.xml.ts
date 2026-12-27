import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { data } from '../data/site-data';

export const GET: APIRoute = async ({ site }) => {
  const studies = await getCollection('caseStudies', ({ data: d }) => !d.draft);
  const pages = [
    { path: '/', updated: data.build.at.slice(0, 10) },
    ...studies.map((s) => ({ path: `/work/${s.id}/`, updated: s.data.updated })),
    { path: '/privacy/', updated: '2026-10-05' },
  ];
  const urls = pages.map((p) => `  <url><loc>${new URL(p.path, site)}</loc><lastmod>${p.updated}</lastmod></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
