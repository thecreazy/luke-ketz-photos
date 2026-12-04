'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/** Mounted once in the layout: tells the visit counter which page is on screen (no cookies). */
export function Hits() {
  const pathname = usePathname()
  useEffect(() => {
    // Respect "Do Not Track" and Global Privacy Control.
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
    if (nav.doNotTrack === '1' || nav.globalPrivacyControl) return
    try {
      navigator.sendBeacon(
        '/hit',
        new Blob([JSON.stringify({ path: pathname })], { type: 'application/json' }),
      )
    } catch {
      // The counter is optional: never get in the way of the page.
    }
  }, [pathname])
  return null
}
