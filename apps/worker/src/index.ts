import { handle, type RateBucket } from './app'
import { d1Store } from './store'

export { pixelResponse } from './app'

export interface Env {
  DB: D1Database
  /** Optional. Without these bindings the worker runs with no rate limits. */
  INSTALL_LIMITER?: RateLimit
  API_LIMITER?: RateLimit
}

/** Builds the rate limit check from whichever limiter bindings are configured. */
export function limiter(env: Pick<Env, 'INSTALL_LIMITER' | 'API_LIMITER'>) {
  return async (bucket: RateBucket, key: string): Promise<boolean> => {
    const binding = bucket === 'install' ? env.INSTALL_LIMITER : env.API_LIMITER
    if (!binding) return true
    try {
      return (await binding.limit({ key })).success
    } catch {
      // A limiter outage must not take tracking down with it.
      console.error('Rate limiter failed, allowing the request')
      return true
    }
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      return await handle(request, d1Store(env.DB), {
        now: Date.now(),
        defer: (work) => ctx.waitUntil(work),
        allow: limiter(env),
        clientAddress: request.headers.get('cf-connecting-ip'),
      })
    } catch {
      console.error('Request failed')
      return new Response(JSON.stringify({ error: 'Something went wrong.' }), {
        status: 500,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      })
    }
  },
} satisfies ExportedHandler<Env>
