import { d1Store } from './store'
import { recordOpen } from './tracking'

export interface Env {
  DB: D1Database
}

/** A 1x1 transparent GIF. */
const PIXEL = Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'), (c) => c.charCodeAt(0))

const OPEN_PATH = /^\/o\/([^/]+)\.gif$/

export function pixelResponse(): Response {
  return new Response(PIXEL, {
    headers: {
      'content-type': 'image/gif',
      'content-length': String(PIXEL.length),
      'cache-control': 'no-store, private, max-age=0',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex, nofollow',
    },
  })
}

const notFound = () => new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } })

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url)

    if (pathname === '/robots.txt') {
      return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } })
    }

    const open = OPEN_PATH.exec(pathname)
    if (!open || (request.method !== 'GET' && request.method !== 'HEAD')) return notFound()

    // HEAD is answered but never recorded: no image was loaded.
    if (request.method === 'GET') {
      const work = recordOpen(d1Store(env.DB), {
        token: open[1],
        userAgent: request.headers.get('user-agent'),
        now: Date.now(),
      }).catch(() => {
        // The token is deliberately left out of the log.
        console.error('Recording a tracking image request failed')
      })
      ctx.waitUntil(work)
    }

    // Same response whether or not the token exists, so the URL reveals nothing.
    return pixelResponse()
  },
} satisfies ExportedHandler<Env>
