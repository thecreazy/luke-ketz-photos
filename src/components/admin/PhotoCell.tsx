'use client'

import type { DefaultCellComponentProps } from 'payload'
import React from 'react'

type Row = { url?: string | null }

// A link to open the photo itself in a new tab (a column of the photo lists). The click does not
// select the row, so it also works inside the picker drawer without choosing the photo.
export const PhotoCell = ({ rowData }: DefaultCellComponentProps) => {
  const url = (rowData as Row).url
  if (!url) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      style={{ textDecoration: 'underline' }}
    >
      Open photo
    </a>
  )
}

// The field exists only as a list column: nothing to show in the edit form.
export const NoField = () => null
