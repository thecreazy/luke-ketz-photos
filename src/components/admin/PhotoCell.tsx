'use client'

import type { DefaultCellComponentProps } from 'payload'
import React from 'react'

type Row = { url?: string | null }

// A link to open the photo itself in a new tab, next to its alt text.
export const PhotoCell = ({ rowData, cellData }: DefaultCellComponentProps) => {
  const url = (rowData as Row).url
  const alt = typeof cellData === 'string' ? cellData : ''
  return (
    <span style={{ display: 'inline-flex', gap: 12, alignItems: 'baseline' }}>
      {alt ? <span>{alt}</span> : null}
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          style={{ textDecoration: 'underline' }}
        >
          Open photo
        </a>
      ) : null}
    </span>
  )
}
