import { NextResponse } from 'next/server'
import { isGuestId, markGuestOpened } from '@/lib/data/guests'
import { allowRequest, clientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

/** La carta avisa cuando su destinatario rompe el sello. */
export async function POST(request: Request) {
  let body: { guestId?: unknown }
  try {
    body = (await request.json()) as { guestId?: unknown }
  } catch {
    return NextResponse.json({ error: 'Cuerpo inválido.' }, { status: 400 })
  }
  if (!isGuestId(body.guestId)) {
    return NextResponse.json({ error: 'Enlace inválido.' }, { status: 400 })
  }
  if (!allowRequest(`opened:${clientIp(request)}`, 30, 10 * 60_000)) {
    return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 })
  }
  const found = await markGuestOpened(body.guestId)
  return NextResponse.json({ ok: found }, { status: found ? 200 : 404 })
}
