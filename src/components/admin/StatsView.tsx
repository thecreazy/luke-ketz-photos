import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'
import React from 'react'

import { getDailyStats, getTopPages } from '@/lib/stats'
import type { StatsDay } from '@/lib/stats'

const sum = (days: StatsDay[], key: 'views' | 'visitors') =>
  days.reduce((total, d) => total + d[key], 0)

const card: React.CSSProperties = {
  flex: '1 1 180px',
  padding: 16,
  border: '1px solid var(--theme-elevation-150)',
  borderRadius: 4,
  background: 'var(--theme-elevation-50)',
}

const Card = ({ title, days }: { title: string; days: StatsDay[] }) => (
  <div style={card}>
    <div style={{ opacity: 0.7, fontSize: 13 }}>{title}</div>
    <div style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.2 }}>{sum(days, 'views')}</div>
    <div style={{ fontSize: 13 }}>views · {sum(days, 'visitors')} visitors</div>
  </div>
)

export const StatsView = async ({ initPageResult, params, searchParams }: AdminViewServerProps) => {
  const [days, pages] = await Promise.all([getDailyStats(30), getTopPages(30)])
  const peak = Math.max(1, ...days.map((d) => d.views))

  return (
    <DefaultTemplate
      i18n={initPageResult.req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={initPageResult.req.payload}
      permissions={initPageResult.permissions}
      searchParams={searchParams}
      user={initPageResult.req.user || undefined}
      visibleEntities={initPageResult.visibleEntities}
    >
      <Gutter>
        <h1>Statistics</h1>
        <p>
          Visits to the public site. A reload of the same page within half an hour is not counted
          again, and a person is counted once a day as a visitor. Your own visits while you are
          logged in to the admin, and robots, are left out. Nothing personal is stored.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, margin: '24px 0' }}>
          <Card title="Today" days={days.slice(-1)} />
          <Card title="Last 7 days" days={days.slice(-7)} />
          <Card title="Last 30 days" days={days} />
        </div>

        <h2>Last 30 days</h2>
        <div
          style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 140, marginBottom: 6 }}
          role="img"
          aria-label="Views per day, last 30 days"
        >
          {days.map((d) => (
            <div
              key={d.day}
              title={`${d.day}: ${d.views} views, ${d.visitors} visitors`}
              style={{
                flex: 1,
                height: `${Math.max(2, (d.views / peak) * 100)}%`,
                background: d.views ? 'var(--theme-success-500)' : 'var(--theme-elevation-150)',
                borderRadius: 2,
              }}
            />
          ))}
        </div>
        <div
          style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, opacity: 0.7 }}
        >
          <span>{days[0]?.day}</span>
          <span>{days[days.length - 1]?.day}</span>
        </div>

        <h2 style={{ marginTop: 32 }}>Most viewed pages (30 days)</h2>
        {pages.length === 0 ? (
          <p>No visits yet.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {pages.map((p) => (
                <tr key={p.path} style={{ borderBottom: '1px solid var(--theme-elevation-150)' }}>
                  <td style={{ padding: '8px 0' }}>{p.path}</td>
                  <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: 700 }}>
                    {p.views}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Gutter>
    </DefaultTemplate>
  )
}
