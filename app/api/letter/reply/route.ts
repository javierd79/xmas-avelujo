import { NextResponse } from 'next/server'
import { getGuestById, isGuestId } from '@/lib/data/guests'
import { cleanReplyText, saveReply } from '@/lib/data/replies'
import { REPLY_MAX_LENGTH, REPLY_NAME_MAX_LENGTH } from '@/lib/data/types'
import { allowRequest, clientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

interface ReplyBody {
  guestId?: unknown
  name?: unknown
  message?: unknown
  /** Campo trampa: invisible para personas, lo llenan los bots. */
  website?: unknown
}

/** Lo que el destinatario escribe en la carta para Luis José. */
export async function POST(request: Request) {
  let body: ReplyBody
  try {
    body = (await request.json()) as ReplyBody
  } catch {
    return NextResponse.json({ error: 'No pudimos leer tu mensaje.' }, { status: 400 })
  }

  // Un bot llenó el campo trampa: se le responde como si nada.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return NextResponse.json({ ok: true })
  }

  if (!allowRequest(`reply:${clientIp(request)}`, 6, 10 * 60_000)) {
    return NextResponse.json({ error: 'Ya recibimos varios mensajes desde aquí. Inténtalo en unos minutos.' }, { status: 429 })
  }

  const message = cleanReplyText(body.message, REPLY_MAX_LENGTH)
  if (message.length < 2) {
    return NextResponse.json({ error: 'Escribe tu mensaje antes de enviarlo.' }, { status: 400 })
  }

  let guestId: string | null = null
  let authorName = cleanReplyText(body.name, REPLY_NAME_MAX_LENGTH)

  if (body.guestId !== undefined && body.guestId !== null) {
    const guest = isGuestId(body.guestId) ? await getGuestById(body.guestId) : null
    if (!guest) return NextResponse.json({ error: 'Este enlace ya no es válido.' }, { status: 404 })
    guestId = guest.id
    authorName = guest.full_name
  } else if (authorName.length < 2) {
    return NextResponse.json({ error: 'Escribe tu nombre para que Luis José sepa quién le escribe.' }, { status: 400 })
  }

  const reply = await saveReply({ guestId, authorName, message })
  return NextResponse.json({ ok: true, updatedAt: reply.updated_at })
}
