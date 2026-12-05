import type { CollectionConfig } from 'payload'

import { IMAGE_MIME_TYPES, IMAGE_SIZES } from '@/lib/upload'
import { protectPrivateMedia } from '@/lib/usage'

// Photos of password-protected galleries. Private bucket, readable only by admins:
// the site serves them through signed URLs after the password check.
export const PrivateMedia: CollectionConfig = {
  slug: 'private-media',
  labels: { singular: 'Private photo', plural: 'Private photos' },
  access: { read: ({ req }) => Boolean(req.user) },
  upload: {
    mimeTypes: IMAGE_MIME_TYPES,
    imageSizes: IMAGE_SIZES,
    adminThumbnail: 'sm',
    crop: false,
    focalPoint: false,
  },
  admin: { useAsTitle: 'filename', defaultColumns: ['alt', 'filename', 'openLink'] },
  fields: [
    {
      // A column with a link to the photo. Not on the alt column: a custom cell there would
      // replace Payload's own, and picking a photo from the list (in an article) would stop working.
      name: 'openLink',
      type: 'ui',
      label: 'Open',
      admin: {
        components: {
          Field: '/components/admin/PhotoCell#NoField',
          Cell: '/components/admin/PhotoCell#PhotoCell',
        },
      },
    },
    {
      name: 'alt',
      type: 'text',
      label: 'Alt text',
      admin: {
        description:
          'Describes the photo for people who cannot see it. Leave empty to use the gallery title.',
      },
    },
    { name: 'blurDataURL', type: 'textarea', admin: { readOnly: true, hidden: true } },
  ],
  hooks: { beforeDelete: [protectPrivateMedia] },
}
