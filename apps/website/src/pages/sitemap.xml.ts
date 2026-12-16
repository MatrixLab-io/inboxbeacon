import { getCollection } from 'astro:content'
import type { APIRoute } from 'astro'

// Every page search engines should find. Left out: the 404 page, and /docs/, which redirects to the first doc.
const PAGES = ['/', '/privacy/', '/support/']

export const GET: APIRoute = async ({ site }) => {
  const docs = (await getCollection('docs')).map((entry) => `/docs/${entry.id}/`)
  const urls = [...PAGES, ...docs].map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`)
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
