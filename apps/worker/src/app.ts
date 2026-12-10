import { MAX_EVENTS_PER_PAGE, parsePage, readEvents } from './events'
import { authenticate, createInstallation, parseSelection, registerTokens } from './registration'
import type { Store } from './store'
import { recordOpen } from './tracking'

/** A 1x1 transparent GIF. */
const PIXEL = Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'), (c) => c.charCodeAt(0))

const OPEN_PATH = /^\/o\/([^/]+)\.gif$/
/** Largest accepted request body. 100 hashes need about 7 KB. */
const MAX_BODY_BYTES = 16 * 1024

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

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...headers,
    },
  })

const fail = (status: number, error: string, headers?: Record<string, string>) => json(status, { error }, headers)

/** Reads a JSON body without trusting Content-Length. Returns undefined when it is too large or not JSON. */
async function readJson(request: Request): Promise<unknown> {
  const text = await request.text()
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

export interface Context {
  now: number
  /** Runs work after the response has been sent. */
  defer: (work: Promise<unknown>) => void
}

export async function handle(request: Request, store: Store, ctx: Context): Promise<Response> {
  const { pathname } = new URL(request.url)
  const { method } = request

  if (pathname === '/robots.txt') {
    return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } })
  }

  const open = OPEN_PATH.exec(pathname)
  if (open) {
    if (method !== 'GET' && method !== 'HEAD') return fail(404, 'Not found')
    // HEAD is answered but never recorded: no image was loaded.
    if (method === 'GET') {
      ctx.defer(
        recordOpen(store, { token: open[1], userAgent: request.headers.get('user-agent'), now: ctx.now }).catch(() => {
          // The token is deliberately left out of the log.
          console.error('Recording a tracking image request failed')
        }),
      )
    }
    // Same response whether or not the token exists, so the URL reveals nothing.
    return pixelResponse()
  }

  if (pathname === '/v1/installations') {
    if (method !== 'POST') return fail(405, 'Use POST.', { allow: 'POST' })
    return json(201, await createInstallation(store, ctx.now))
  }

  if (pathname === '/v1/tokens') {
    if (method !== 'POST') return fail(405, 'Use POST.', { allow: 'POST' })
    const installationId = await authenticate(store, request.headers.get('authorization'))
    if (!installationId) return fail(401, 'Missing or invalid credential.', { 'www-authenticate': 'Bearer' })
    const body = await readJson(request)
    if (body === undefined) return fail(400, 'Body must be JSON of at most 16 KB.')
    const result = await registerTokens(store, installationId, body, ctx.now)
    return result.ok ? json(200, { registered: result.registered, expiresAt: result.expiresAt }) : fail(400, result.error)
  }

  if (pathname === '/v1/tokens/revoke' || pathname === '/v1/tokens/delete') {
    if (method !== 'POST') return fail(405, 'Use POST.', { allow: 'POST' })
    const installationId = await authenticate(store, request.headers.get('authorization'))
    if (!installationId) return fail(401, 'Missing or invalid credential.', { 'www-authenticate': 'Bearer' })
    const body = await readJson(request)
    if (body === undefined) return fail(400, 'Body must be JSON of at most 16 KB.')
    const selection = parseSelection(body)
    if (!selection.ok) return fail(400, selection.error)
    return pathname.endsWith('/revoke')
      ? json(200, { revoked: await store.revokeTokens(installationId, selection.tokenHashes, ctx.now) })
      : json(200, { deleted: await store.deleteTokens(installationId, selection.tokenHashes) })
  }

  if (pathname === '/v1/events') {
    if (method !== 'GET') return fail(405, 'Use GET.', { allow: 'GET' })
    const installationId = await authenticate(store, request.headers.get('authorization'))
    if (!installationId) return fail(401, 'Missing or invalid credential.', { 'www-authenticate': 'Bearer' })
    const page = parsePage(new URL(request.url).searchParams)
    if (!page) return fail(400, `after must be a whole number of 0 or more, and limit a whole number from 1 to ${MAX_EVENTS_PER_PAGE}.`)
    return json(200, await readEvents(store, installationId, page))
  }

  return fail(404, 'Not found')
}
