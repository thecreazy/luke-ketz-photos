import Link from 'next/link'
import React from 'react'

const link: React.CSSProperties = { display: 'block', padding: '8px 0', fontWeight: 600 }

export const NavLink = () => (
  <>
    <Link href="/admin/upload-photos" style={link}>
      Upload photos
    </Link>
    <Link href="/admin/stats" style={link}>
      Statistics
    </Link>
  </>
)
