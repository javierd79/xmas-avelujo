import { Cormorant_Garamond, Libre_Caslon_Display, Libre_Caslon_Text, Pinyon_Script } from 'next/font/google'

// Caslon: la tipografía de la papelería heritage americana. Next.js las
// descarga en el build y las sirve desde el propio dominio.
export const caslonDisplay = Libre_Caslon_Display({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-caslon-display',
  display: 'swap',
})

export const caslonText = Libre_Caslon_Text({
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  variable: '--font-caslon-text',
  display: 'swap',
})

// Solo para el nombre del destinatario en el sobre, como caligrafía.
export const pinyon = Pinyon_Script({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-pinyon',
  display: 'swap',
})

// La misma serif de la invitación de boda: el mundo de la carta habla igual.
export const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
})

export const xmasFontVariables = `${caslonDisplay.variable} ${caslonText.variable} ${pinyon.variable} ${cormorant.variable}`
