import type { Metadata } from 'next'
import ChristmasCard from '@/components/xmas/ChristmasCard'
import { getPublicGuest, isGuestId } from '@/lib/data/guests'
import { getReplyForGuest } from '@/lib/data/replies'
import { CARD_DESCRIPTION, CARD_TITLE, OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/site'
import { getEnvelopeFilm } from '@/lib/xmas/film'
import { xmasFontVariables } from '@/lib/xmas/fonts'

interface PageProps {
  searchParams: Promise<{ guest?: string | string[] }>
}

function getGuestId(value: string | string[] | undefined) {
  const guestId = typeof value === 'string' ? value : null
  return isGuestId(guestId) ? guestId : null
}

function cleanName(name: string | null | undefined) {
  return name?.trim().replace(/\s+/g, ' ').slice(0, 80) || null
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { guest } = await searchParams
  const guestId = getGuestId(guest)
  const guestName = cleanName(guestId ? (await getPublicGuest(guestId))?.full_name : null)

  const title = guestName ? `${guestName}, tienes una carta de Navidad` : CARD_TITLE
  const description = CARD_DESCRIPTION
  const url = new URL('/', SITE_URL)
  if (guestId) url.searchParams.set('guest', guestId)
  const imageUrl = new URL(OG_IMAGE, SITE_URL).toString()

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url.toString() },
    openGraph: {
      type: 'website',
      url: url.toString(),
      siteName: SITE_NAME,
      locale: 'es_VE',
      title,
      description,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: 'Sobre de Navidad sellado con el lacre de Avelujo' }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [imageUrl] },
    // Cartas personales: que no aparezcan en buscadores.
    robots: { index: false, follow: false },
  }
}

export default async function Page({ searchParams }: PageProps) {
  const { guest } = await searchParams
  const guestId = getGuestId(guest)
  const guestData = guestId ? await getPublicGuest(guestId) : null
  const reply = guestData ? await getReplyForGuest(guestData.id).catch(() => null) : null

  // Sin invitado válido se muestra la carta con el saludo general del PDF.
  return (
    <div className={xmasFontVariables}>
      <ChristmasCard
        name={guestData?.full_name ?? null}
        gender={guestData?.gender ?? null}
        film={getEnvelopeFilm()}
        guestId={guestData?.id ?? null}
        initialReply={reply?.message ?? null}
      />
    </div>
  )
}
