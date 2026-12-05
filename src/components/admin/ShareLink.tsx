'use client'

import { FieldLabel, useFormFields } from '@payloadcms/ui'
import React, { useState } from 'react'

// The full address of a private gallery, ready to copy and send to the client. The slug is made
// from the title when the gallery is saved, so a new gallery has no link until then.
export const ShareLink = () => {
  const slug = useFormFields(([fields]) => fields.slug?.value)
  const [copied, setCopied] = useState(false)
  const link = typeof slug === 'string' && slug ? `${window.location.origin}/galleries/${slug}` : ''

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the field is selectable, the link can be copied by hand.
    }
  }

  return (
    <div className="field-type" style={{ marginBottom: 'var(--base)' }}>
      <FieldLabel label="Link to share" />
      {link ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            readOnly
            value={link}
            aria-label="Link to share"
            onFocus={(e) => e.currentTarget.select()}
            style={{ flex: 1, padding: '10px 12px', font: 'inherit' }}
          />
          <button
            type="button"
            className="btn btn--style-secondary btn--size-medium"
            onClick={copy}
          >
            <span className="btn__content">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      ) : (
        <p style={{ opacity: 0.7, margin: 0 }}>Save the gallery to get its link.</p>
      )}
    </div>
  )
}
