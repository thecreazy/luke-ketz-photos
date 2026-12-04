import { createHash } from 'node:crypto'

import { sql } from '@payloadcms/db-postgres'

import { env } from './env'
import { payload } from './payload'

// A simple visit counter kept in our own database: no cookies, no IP address stored. A visitor is
// a hash of address + browser + day, so it changes every day and cannot be traced back to a person.

const TZ = 'Europe/Rome'
/** A reload (or coming back) to the same page within this time is not a new view. */
const SAME_PAGE_MINUTES = 30

// Crawlers, link previews, uptime checks and headless browsers (e2e, Lighthouse) are not visitors.
const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|lighthouse|headless|monitor|curl|wget|python|node-fetch|axios|go-http/i

export const isBot = (userAgent: string | null) => !userAgent || BOT.test(userAgent)

/** Today's date in the site's time zone, as YYYY-MM-DD. */
export const dayInRome = (date = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(date)

const visitorHash = (day: string, ip: string, userAgent: string) =>
  createHash('sha256')
    .update(`${env.PAYLOAD_SECRET}|${day}|${ip}|${userAgent}`)
    .digest('hex')
    .slice(0, 24)

/** Only real pages of the site: no admin, API or private galleries; short and clean. */
export const cleanPath = (value: unknown): string | null => {
  if (typeof value !== 'string' || value.length > 200 || !value.startsWith('/')) return null
  const path = value.split(/[?#]/)[0]?.replace(/\/+$/, '') || '/'
  if (/^\/(admin|api|galleries|hit)(\/|$)/.test(path)) return null
  return path
}

const rowsOf = (result: unknown) => (result as { rows?: unknown[] }).rows ?? []

/** Counts one view of `path`. Never throws: a failing counter must not touch the site. */
export async function recordView(path: string, ip: string, userAgent: string) {
  try {
    const { db } = await payload()
    const drizzle = db.drizzle
    const day = dayInRome()
    const hash = visitorHash(day, ip, userAgent)

    // The same visitor on the same page in the last minutes: a reload, not a view.
    const fresh = rowsOf(
      await drizzle.execute(sql`
        INSERT INTO stats_seen (hash, path, seen_at) VALUES (${hash}, ${path}, now())
        ON CONFLICT (hash, path) DO UPDATE SET seen_at = now()
          WHERE stats_seen.seen_at < now() - ${`${SAME_PAGE_MINUTES} minutes`}::interval
        RETURNING 1`),
    )
    if (fresh.length === 0) return

    const firstToday = rowsOf(
      await drizzle.execute(sql`
        INSERT INTO stats_visitors (day, hash) VALUES (${day}::date, ${hash})
        ON CONFLICT DO NOTHING RETURNING 1`),
    )
    const newVisitor = firstToday.length > 0 ? 1 : 0

    await drizzle.execute(sql`
      INSERT INTO stats_days (day, views, visitors) VALUES (${day}::date, 1, ${newVisitor})
      ON CONFLICT (day) DO UPDATE SET views = stats_days.views + 1,
        visitors = stats_days.visitors + ${newVisitor}`)
    await drizzle.execute(sql`
      INSERT INTO stats_pages (day, path, views) VALUES (${day}::date, ${path}, 1)
      ON CONFLICT (day, path) DO UPDATE SET views = stats_pages.views + 1`)

    // Housekeeping now and then: the anonymous hashes are only needed for a day.
    if (Math.random() < 0.02) {
      await drizzle.execute(sql`DELETE FROM stats_seen WHERE seen_at < now() - interval '1 day'`)
      await drizzle.execute(sql`DELETE FROM stats_visitors WHERE day < ${day}::date`)
    }
  } catch (error) {
    console.error('Visit counter failed', error)
  }
}

export type StatsDay = { day: string; views: number; visitors: number }
export type StatsPage = { path: string; views: number }

const num = (value: unknown) => Number(value ?? 0)

/** The last `days` days (today included), oldest first, with the days without visits at zero. */
export async function getDailyStats(days: number): Promise<StatsDay[]> {
  const { db } = await payload()
  const today = dayInRome()
  const rows = rowsOf(
    await db.drizzle.execute(sql`
      SELECT to_char(day, 'YYYY-MM-DD') AS day, views, visitors FROM stats_days
      WHERE day > ${today}::date - ${days}::int ORDER BY day`),
  ) as { day: string; views: number; visitors: number }[]
  const byDay = new Map(rows.map((r) => [r.day, r]))
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(`${today}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() - (days - 1 - i))
    const key = d.toISOString().slice(0, 10)
    const r = byDay.get(key)
    return { day: key, views: num(r?.views), visitors: num(r?.visitors) }
  })
}

/** The most viewed pages of the last `days` days. */
export async function getTopPages(days: number, limit = 10): Promise<StatsPage[]> {
  const { db } = await payload()
  const today = dayInRome()
  const rows = rowsOf(
    await db.drizzle.execute(sql`
      SELECT path, sum(views)::int AS views FROM stats_pages
      WHERE day > ${today}::date - ${days}::int
      GROUP BY path ORDER BY views DESC, path LIMIT ${limit}`),
  ) as { path: string; views: number }[]
  return rows.map((r) => ({ path: r.path, views: num(r.views) }))
}
