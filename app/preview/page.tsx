import type { Metadata } from 'next'
import ChristmasCard from '@/components/xmas/ChristmasCard'
import { getEnvelopeFilm } from '@/lib/xmas/film'
import type { Gender } from '@/lib/data/types'
import { xmasFontVariables } from '@/lib/xmas/fonts'

export const metadata: Metadata = {
  title: 'Vista previa · Tarjeta de Navidad 2026',
  robots: { index: false, follow: false },
}

interface PreviewProps {
  searchParams: Promise<{ nombre?: string | string[]; genero?: string | string[]; sobre?: string }>
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/**
 * Vista previa para aprobar el diseño sin crear destinatarios:
 *   /preview                          → "Querida María"
 *   /preview?nombre=Andrés&genero=m   → "Querido Andrés"
 *   /preview?nombre=                   → saludo genérico del PDF
 */
export default async function PreviewPage({ searchParams }: PreviewProps) {
  const params = await searchParams
  const rawName = first(params.nombre)
  const name = rawName === undefined ? 'María' : rawName.slice(0, 80)
  const rawGender = first(params.genero)
  const gender: Gender | null =
    rawGender === 'm' || rawGender === 'male'
      ? 'male'
      : rawGender === 'f' || rawGender === 'female' || rawGender === undefined
        ? 'female'
        : null

  const film = params.sobre === 'dibujado' ? null : getEnvelopeFilm()

  return (
    <div className={xmasFontVariables}>
      <ChristmasCard name={name || null} gender={gender} film={film} replyMode="preview" />
    </div>
  )
}
