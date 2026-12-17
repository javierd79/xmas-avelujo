/**
 * Dominio público de la tarjeta. Se toma de NEXT_PUBLIC_SITE_URL; en Vercel,
 * si no está definido, se usa el dominio de producción del proyecto.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')

export const OG_IMAGE = '/xmas/og.jpg'

export const SITE_NAME = 'Avelujo · Navidad 2026'
export const CARD_TITLE = 'Luz, Gratitud y Esperanza · Navidad 2026'
export const CARD_DESCRIPTION = 'Una carta de Navidad de Luis José Avendaño. Rompe el sello para leerla.'
