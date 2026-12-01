export const SITE_CONFIG = {
  name: 'QReating',
  url: (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://scanme-qr.vercel.app'
  ).replace(/\/+$/, ''),
  contactEmail:
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || 'phattana.dev@gmail.com',
  googleSiteVerification:
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || '',
  adsense: {
    clientId: process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || '',
    slots: {
      banner: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BANNER?.trim() || '',
      scanner: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SCANNER?.trim() || '',
      play: process.env.NEXT_PUBLIC_ADSENSE_SLOT_PLAY?.trim() || '',
    },
  },
} as const;
