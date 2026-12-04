import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { allowHit, clientIp } from '@/lib/ratelimit'
import { cleanPath, isBot, recordView } from '@/lib/stats'

// The page sends its address here once it is on screen (see src/site/Hits.tsx).
export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204 })
  const userAgent = request.headers.get('user-agent')
  // Whoever is logged in to the admin (Luke, the owner) is not a visitor, nor are bots.
  if (isBot(userAgent) || request.cookies.has('payload-token')) return done

  let path: string | null = null
  try {
    path = cleanPath((await request.json())?.path)
  } catch {
    return done
  }
  const ip = clientIp(request.headers)
  if (!path || !(await allowHit(ip))) return done

  await recordView(path, ip, userAgent ?? '')
  return done
}
