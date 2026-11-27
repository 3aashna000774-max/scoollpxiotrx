import { NextRequest, NextResponse } from 'next/server'

const ALLOWED_PATHS = new Set([
  'public/time',
  'public/instruments',
  'public/open-interest',
  'market/trades',
  'market/history-trades',
  'market/candles',
  'market/history-candles',
])

const UPSTREAM_BASES = [
  'https://www.okx.com/api/v5',
  'https://my.okx.com/api/v5',
] as const

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params
  const joined = path.join('/')
  if (!ALLOWED_PATHS.has(joined)) {
    return NextResponse.json({ code: '400', msg: `Unsupported OKX endpoint: ${joined}`, data: [] }, { status: 400 })
  }

  const search = request.nextUrl.search
  let lastError = 'Upstream request failed'

  for (const base of UPSTREAM_BASES) {
    try {
      const upstream = await fetch(`${base}/${joined}${search}`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Omniscient-XAU-Terminal/1.0',
        },
      })
      const text = await upstream.text()
      const headers = new Headers({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      const retryAfter = upstream.headers.get('retry-after')
      if (retryAfter) headers.set('Retry-After', retryAfter)
      return new NextResponse(text, { status: upstream.status, headers })
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Upstream timeout'
    }
  }

  return NextResponse.json(
    { code: '504', msg: `OKX upstream unreachable (${lastError})`, data: [] },
    { status: 504, headers: { 'Cache-Control': 'no-store' } },
  )
}
