import { handle } from './app'
import { d1Store } from './store'

export { pixelResponse } from './app'

export interface Env {
  DB: D1Database
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      return await handle(request, d1Store(env.DB), { now: Date.now(), defer: (work) => ctx.waitUntil(work) })
    } catch {
      console.error('Request failed')
      return new Response(JSON.stringify({ error: 'Something went wrong.' }), {
        status: 500,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      })
    }
  },
} satisfies ExportedHandler<Env>
